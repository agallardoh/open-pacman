// game.js
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS.

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

const PACMAN_SPEED = 0.125; // 1/8 celda/frame -> alinea cada 8 frames
const GHOST_SPEED = 0.1;    // 1/10 celda/frame
const POWER_DURATION_MS = 8000;

// Crea una partida nueva. Copia MAZE (pristino) a game.grid para poder comer
// dots sin destruir el original, y reiniciar.
function createGame() {
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;

  let dots = 0;
  for ( const row of grid ) for ( const v of row ) if ( v === 2 || v === 4 ) dots++;

  return {
    state: 'start',
    roundElapsedMs: 0,
    powerRemainingMs: 0,
    ghostCombo: 0,
    score: 0,
    lives: 3,
    dotsRemaining: dots,
    grid,
    pacman: {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: 'left',
      nextDir: null,
      speed: PACMAN_SPEED,
    },
    ghosts: GHOST_STARTS.map( ( g ) => ( {
      x: g.x,
      y: g.y,
      dir: 'up',
      speed: GHOST_SPEED,
      kind: g.kind,
      releaseMs: g.releaseMs,
      phase: 'waiting',
      ...( g.kind === 'patrol' ? { patrolIndex: 0 } : {} ),
    } ) ),
  };
}

function aligned( v ) {
  return Math.abs( v - Math.round( v ) ) < 1e-3;
}

// Una celda es muro para el actor dado?
//   pacman: bloqueado por pared (1) y puerta (3)
//   ghost:  bloqueado solo por pared (1)
function isWall( grid, x, y, actor ) {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const v = grid[ y ][ x ];
  if ( v === 1 ) return true;
  if ( v === 3 && actor === 'pacman' ) return true;
  return false;
}

// Puede el actor avanzar desde (x,y) en la direccion dir?
function canMove( grid, x, y, dir, actor ) {
  const d = DIRS[ dir ];
  if ( !d ) return false;
  const tx = x + d.x;
  const ty = y + d.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( ty === TUNNEL_ROW && ( tx < 0 || tx >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, tx, ty, actor );
}

function wrapTunnel( a, width ) {
  if ( Math.round( a.y ) === TUNNEL_ROW ) {
    if ( a.x < 0 ) a.x += width;
    else if ( a.x >= width ) a.x -= width;
  }
}

function collectTile( game, x, y ) {
  const tile = game.grid[ y ][ x ];
  if ( tile !== 2 && tile !== 4 ) return;
  game.grid[ y ][ x ] = 0;
  game.dotsRemaining--;
  game.score += tile === 4 ? 50 : 10;
  if ( tile === 4 ) {
    game.powerRemainingMs = POWER_DURATION_MS;
    game.ghostCombo = 0;
  }
}

function movePacman( game ) {
  const p = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( p.x ) && aligned( p.y ) ) {
    p.x = Math.round( p.x );
    p.y = Math.round( p.y );

    // Aplicar giro pendiente si es posible.
    if ( p.nextDir && canMove( grid, p.x, p.y, p.nextDir, 'pacman' ) ) {
      p.dir = p.nextDir;
      p.nextDir = null;
    }
    collectTile( game, p.x, p.y );
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, p.x, p.y, p.dir, 'pacman' ) ) return;
  }

  const d = DIRS[ p.dir ];
  p.x += d.x * p.speed;
  p.y += d.y * p.speed;
  wrapTunnel( p, width );
  if ( aligned( p.x ) && aligned( p.y ) ) {
    collectTile( game, Math.round( p.x ), Math.round( p.y ) );
  }
}

function ghostNeighbors( grid, x, y, allowDoor = false ) {
  const neighbors = [];
  for ( const [ dir, d ] of Object.entries( DIRS ) ) {
    if ( !canMove( grid, x, y, dir, 'ghost' ) ) continue;
    const next = { x: x + d.x, y: y + d.y, dir };
    wrapTunnel( next, grid[ 0 ].length );
    if ( !allowDoor && grid[ next.y ][ next.x ] === 3 ) continue;
    neighbors.push( next );
  }
  return neighbors;
}

function shortestStep( grid, start, target, allowDoor = false ) {
  if ( start.x === target.x && start.y === target.y ) return null;
  const width = grid[ 0 ].length;
  const seen = new Set( [ start.y * width + start.x ] );
  const queue = [ { x: start.x, y: start.y, first: null } ];
  for ( let i = 0; i < queue.length; i++ ) {
    const current = queue[ i ];
    for ( const next of ghostNeighbors( grid, current.x, current.y, allowDoor ) ) {
      const key = next.y * width + next.x;
      if ( seen.has( key ) ) continue;
      const first = current.first || next.dir;
      if ( next.x === target.x && next.y === target.y ) return first;
      seen.add( key );
      queue.push( { x: next.x, y: next.y, first } );
    }
  }
  return null;
}

function pacmanTarget( grid, p, steps ) {
  const target = { x: Math.round( p.x ), y: Math.round( p.y ) };
  wrapTunnel( target, grid[ 0 ].length );
  for ( let i = 0; i < steps; i++ ) {
    if ( !canMove( grid, target.x, target.y, p.dir, 'pacman' ) ) break;
    target.x += DIRS[ p.dir ].x;
    target.y += DIRS[ p.dir ].y;
    wrapTunnel( target, grid[ 0 ].length );
  }
  return target;
}

// Una búsqueda en anchura desde Pac-Man mide la distancia por los pasillos,
// incluido el túnel; la puerta del corral no es una salida de huida.
function fleeStep( grid, g, target ) {
  const exits = ghostNeighbors( grid, g.x, g.y );
  const distance = grid.map( ( row ) => Array( row.length ).fill( -1 ) );
  const queue = [ target ];
  distance[ target.y ][ target.x ] = 0;
  for ( let i = 0; i < queue.length; i++ ) {
    const { x, y } = queue[ i ];
    for ( const next of ghostNeighbors( grid, x, y ) ) {
      if ( distance[ next.y ][ next.x ] !== -1 ) continue;
      distance[ next.y ][ next.x ] = distance[ y ][ x ] + 1;
      queue.push( next );
    }
  }
  let best = null;
  for ( const exit of exits ) {
    if ( !best || distance[ exit.y ][ exit.x ] > distance[ best.y ][ best.x ] ) best = exit;
  }
  return best && best.dir;
}

function decideGhost( game, g ) {
  const grid = game.grid;
  const p = game.pacman;
  if ( game.powerRemainingMs > 0 ) {
    g.dir = fleeStep( grid, g, pacmanTarget( grid, p, 0 ) );
    return;
  }
  if ( g.kind === 'hunter' || g.kind === 'ambusher' ) {
    g.dir = shortestStep( grid, g, pacmanTarget( grid, p, g.kind === 'ambusher' ? 4 : 0 ) );
    return;
  }
  if ( g.kind === 'patrol' ) {
    const target = PATROL_POINTS[ g.patrolIndex ];
    if ( g.x === target.x && g.y === target.y ) {
      g.patrolIndex = ( g.patrolIndex + 1 ) % PATROL_POINTS.length;
    }
    g.dir = shortestStep( grid, g, PATROL_POINTS[ g.patrolIndex ] );
    return;
  }

  const exits = ghostNeighbors( grid, g.x, g.y ).map( ( next ) => next.dir );
  const options = exits.filter( ( dir ) => dir !== OPPOSITE[ g.dir ] );
  const choices = options.length ? options : exits;

  g.dir = choices[ Math.floor( Math.random() * choices.length ) ];
}

function moveGhost( game, g ) {
  const grid = game.grid;
  const width = grid[ 0 ].length;
  if ( g.phase === 'captured' ) {
    if ( game.powerRemainingMs > 0 ) return;
    g.phase = 'exiting';
  } else if ( g.phase === 'waiting' ) {
    if ( game.roundElapsedMs < g.releaseMs ) return;
    g.phase = 'exiting';
  }

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );
    wrapTunnel( g, width );
    if ( g.phase === 'exiting' ) g.dir = shortestStep( grid, g, GHOST_EXIT, true );
    else decideGhost( game, g );
    if ( !canMove( grid, g.x, g.y, g.dir, 'ghost' ) ) return;
  }

  const d = DIRS[ g.dir ];
  g.x += d.x * g.speed;
  g.y += d.y * g.speed;
  wrapTunnel( g, width );
  if ( g.phase === 'exiting' && aligned( g.x ) && aligned( g.y ) &&
    Math.round( g.x ) === GHOST_EXIT.x && Math.round( g.y ) === GHOST_EXIT.y ) {
    g.phase = 'active';
  }
}

function resetPositions( game ) {
  game.roundElapsedMs = 0;
  const p = game.pacman;
  p.x = PACMAN_START.x;
  p.y = PACMAN_START.y;
  p.dir = 'left';
  p.nextDir = null;
  game.ghosts.forEach( ( g, i ) => {
    g.x = GHOST_STARTS[ i ].x;
    g.y = GHOST_STARTS[ i ].y;
    g.dir = 'up';
    g.phase = 'waiting';
    if ( g.kind === 'patrol' ) g.patrolIndex = 0;
  } );
}

function collides( a, b ) {
  return Math.abs( a.x - b.x ) < 0.5 && Math.abs( a.y - b.y ) < 0.5;
}

function update( game, elapsedMs ) {
  game.roundElapsedMs += elapsedMs;
  game.powerRemainingMs = Math.max( 0, game.powerRemainingMs - elapsedMs );
  if ( game.powerRemainingMs === 0 ) game.ghostCombo = 0;
  movePacman( game );
  game.ghosts.forEach( ( g ) => moveGhost( game, g ) );

  for ( const [ i, g ] of game.ghosts.entries() ) {
    if ( collides( game.pacman, g ) ) {
      if ( game.powerRemainingMs > 0 ) {
        if ( g.phase === 'active' ) {
          game.score += 200 * 2 ** game.ghostCombo;
          game.ghostCombo++;
          g.x = GHOST_STARTS[ i ].x;
          g.y = GHOST_STARTS[ i ].y;
          g.dir = 'up';
          g.phase = 'captured';
        }
        continue;
      }
      game.lives--;
      if ( game.lives <= 0 ) {
        game.state = 'lost';
        return;
      }
      resetPositions( game );
      break;
    }
  }

  if ( game.dotsRemaining <= 0 ) game.state = 'won';
}

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
