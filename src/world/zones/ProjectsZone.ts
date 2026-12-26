import {gallery} from './Building'
import {PROJECTS} from '../../data/portfolio'
import type {Structure} from '../structures/Structure'
import type {Game} from '../../engine/Game'
export function projects(game:Game,m:Structure){gallery(game,m,'Projects',PROJECTS)}
