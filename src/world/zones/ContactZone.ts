import {gallery} from './Building'
import {resumePrinter} from '../structures/ResumePrinter'
import {CONTACT_LINKS} from '../../data/portfolio'
import type {Structure} from '../structures/Structure'
import type {Game} from '../../engine/Game'
export function contact(game:Game,m:Structure){
 gallery(game,m,'Contact',CONTACT_LINKS)
 resumePrinter(game)
}
