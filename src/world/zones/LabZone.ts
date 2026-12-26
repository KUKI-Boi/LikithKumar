import {gallery} from './Building'
import {LAB_EXPERIMENTS} from '../../data/portfolio'
import type {Structure} from '../structures/Structure'
import type {Game} from '../../engine/Game'
export function lab(game:Game,m:Structure){gallery(game,m,'Lab',LAB_EXPERIMENTS)}
