// A clean checkout already contains the playable full game in docs.
// Two test groups also inspect generated files, including the compact build.
import {existsSync} from 'node:fs'
import {GAME_TITLE} from '../src/title.js'

const required=['docs/game.html','dist/'+GAME_TITLE+'.html','dist/pubg-replication.html']
if(!required.every(p=>existsSync(p))){
 delete process.env.QUICK
 await import('./build.js')
}
