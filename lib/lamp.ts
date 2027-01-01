/** The parked bike's headlamp, shared with the slate shader. Page coordinates, CSS pixels. */
export const lamp = {
  x: 0,
  y: 0,
  power: 0,
  reach: 620,
  onChange: () => {},
  set(x: number, y: number, power: number, reach: number) {
    if (this.x === x && this.y === y && this.power === power && this.reach === reach) return
    Object.assign(this, { x, y, power, reach })
    this.onChange()
  },
}
