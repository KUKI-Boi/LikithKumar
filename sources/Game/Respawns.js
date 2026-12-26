import * as THREE from 'three'

export class Respawns
{
    constructor(stations)
    {
        this.defaultName = 'landing'
        this.items = new Map()
        this.items.set('landing', { position: new THREE.Vector3(-7, .7, 2), rotation: -Math.PI / 2 })
        for (const station of stations) {
            this.items.set(station.name, {
                position: new THREE.Vector3(station.x, .7, 2),
                rotation: station.x > 0 ? Math.PI / 2 : -Math.PI / 2
            })
        }
    }

    getByName(name)
    {
        return this.items.get(name)
    }

    getDefault()
    {
        return this.items.get(this.defaultName)
    }

    getClosest(position)
    {
        let closestItem = null
        let closestDistance = Infinity

        this.items.forEach((item) =>
        {
            const distance = Math.hypot(item.position.x - position.x, item.position.z - position.z)

            if(distance < closestDistance)
            {
                closestDistance = distance
                closestItem = item
            }
        })

        return closestItem
    }
}
