import { Events } from './Events.js'


export class Zones
{
    constructor(game)
    {
        this.game = game

        this.items = []

        this.game.ticker.events.on('tick', () =>
        {
            this.update()
        }, 8)

    }

    create(type = 'sphere', position, radius)
    {
        const zone = { type, position, radius, isIn: false }
        zone.events = new Events()
        this.items.push(zone)

        return zone
    }

    update()
    {
        for(const zone of this.items)
        {
            const player = this.game.player.position
            const center = zone.position
            const distance = zone.type === 'cylinder'
                ? Math.hypot(player.x - center.x, player.z - center.z)
                : player.distanceTo(center)
            if(distance < zone.radius)
            {
                if(!zone.isIn)
                {
                    zone.isIn = true
                    zone.events.trigger('enter', [ zone ])
                }
            }
            else
            {
                if(zone.isIn)
                {
                    zone.isIn = false
                    zone.events.trigger('leave', [ zone ])
                }
            }
        }
    }
}
