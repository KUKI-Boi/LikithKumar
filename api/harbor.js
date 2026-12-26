import { createServer } from 'node:http'
import attachHarbor from '../server/harbor.cjs'

const server = createServer((_, response) => response.writeHead(426).end())
attachHarbor(server)
export default server
