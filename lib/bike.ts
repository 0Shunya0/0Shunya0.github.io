// Karthikeya's Super Meteor 650, side on, in millimetres.
// Origin: ground under the rear axle. x forward, y up.
// Wheelbase 1500, seat 740, 100/90-19 front and 150/80-16 rear tyres.

import { CHALK } from "./chalk"

type P = [number, number]
type C = CanvasRenderingContext2D

const REAR = { x: 0, y: 323, r: 323, rim: 212, disc: 150 }
const FRONT = { x: 1500, y: 331, r: 331, rim: 246, disc: 160 }

export interface Pose {
  /** Pixels per millimetre. */
  scale: number
  /** Where the origin sits, in canvas pixels. */
  at: P
  facing?: 1 | -1
  rider?: boolean
  /** Wheel rotation, radians. */
  roll?: number
  /** Body pitch, radians. Positive lifts the front. */
  pitch?: number
  /** Suspension compression, mm. */
  squat?: number
  /** Sideways engine shake, mm. */
  shake?: number
  lamp?: number
}

function trace(c: C, pts: P[], closed: boolean) {
  const n = pts.length
  const get = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))])
  c.beginPath()
  c.moveTo(...pts[0])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, d, e] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1])
  }
  if (closed) c.closePath()
}

export function drawBike(c: C, pose: Pose) {
  const { scale: k, at, facing = 1, rider = false, roll = 0, pitch = 0, squat = 0, shake = 0, lamp = 1 } = pose
  const fine = k > 0.15
  const px = 1 / k
  const W = fine ? 2.3 : 1.35 // main line, in pixels
  c.save()
  c.translate(at[0], at[1])
  c.scale(k * facing, -k)
  c.lineCap = c.lineJoin = "round"

  const line = (w: number, color = CHALK.white, alpha = 1) => {
    c.strokeStyle = color
    c.lineWidth = w * px
    c.globalAlpha = alpha
  }
  const open = (pts: P[], w = W, color = CHALK.white, alpha = 1) => {
    line(w, color, alpha)
    trace(c, pts, false)
    c.stroke()
  }
  /** A solid part: hides what is behind it, then gets a tone and an outline. */
  const solid = (pts: P[], tone = 0, w = W, color = CHALK.white, sharp = false, fill = color) => {
    if (sharp) {
      c.beginPath()
      pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)))
      c.closePath()
    } else trace(c, pts, true)
    knock()
    if (tone) {
      c.globalAlpha = tone
      c.fillStyle = fill
      c.fill()
    }
    line(w, color)
    c.stroke()
  }
  const knock = () => {
    c.globalAlpha = 1
    c.globalCompositeOperation = "destination-out"
    c.fill()
    c.globalCompositeOperation = "source-over"
  }
  const ring = (x: number, y: number, r: number, w = W, color = CHALK.white, alpha = 1, tone = 0) => {
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    if (tone) {
      knock()
      c.globalAlpha = tone
      c.fillStyle = color
      c.fill()
    }
    line(w, color, alpha)
    c.stroke()
  }

  const wheel = (o: typeof REAR) => {
    c.beginPath()
    c.arc(o.x, o.y, o.r, 0, 7)
    knock()
    const t = (o.r - o.rim) * 0.62
    ring(o.x, o.y, o.r - t / 2, t * k, CHALK.white, fine ? 0.3 : 0.42)
    ring(o.x, o.y, o.r - px, W)
    ring(o.x, o.y, o.rim, W * 0.8)
    const spokes = fine ? 10 : 5
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * 2 * Math.PI - roll
      const d = fine ? 0.055 : 0
      for (const s of fine ? [-1, 1] : [0]) {
        line(W * (fine ? 0.7 : 0.9), CHALK.white, 0.85)
        c.beginPath()
        c.moveTo(o.x + 48 * Math.cos(a + s * 0.3), o.y + 48 * Math.sin(a + s * 0.3))
        c.lineTo(o.x + o.rim * Math.cos(a + s * d), o.y + o.rim * Math.sin(a + s * d))
        c.stroke()
      }
    }
    if (fine) {
      ring(o.x, o.y, o.disc, W * 0.9, CHALK.blue, 0.95)
      ring(o.x, o.y, o.disc - 34, W * 0.6, CHALK.blue, 0.7)
      c.fillStyle = CHALK.blue
      c.globalAlpha = 0.8
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * 2 * Math.PI - roll
        c.beginPath()
        c.arc(o.x + (o.disc - 17) * Math.cos(a), o.y + (o.disc - 17) * Math.sin(a), 5, 0, 7)
        c.fill()
      }
    }
    ring(o.x, o.y, fine ? 34 : 40, W * 0.8, CHALK.white, 1, 0.5)
  }

  wheel(REAR)
  wheel(FRONT)

  // everything sprung moves together
  c.save()
  c.translate(shake, -squat)
  c.translate(60, 323)
  c.rotate(pitch)
  c.translate(-60, -323)

  // front end
  solid([[1188, 372], [1196, 520], [1290, 650], [1440, 704], [1600, 690], [1742, 604], [1730, 588], [1590, 664], [1440, 676], [1312, 624], [1226, 508], [1214, 372]], 0.5, W, CHALK.white, false, CHALK.dust)
  solid([[1488, 318], [1532, 340], [1330, 742], [1286, 720]], 0.5, W, CHALK.white, true)
  solid([[1284, 716], [1336, 744], [1180, 1062], [1126, 1036]], 0.1, W, CHALK.white, true)
  if (fine) {
    open([[1362, 640], [1318, 618]], W * 0.7)
    solid([[1374, 400], [1432, 420], [1420, 480], [1368, 456]], 0.25, W * 0.8, CHALK.white, true)
  }

  // frame, cooler
  open([[1120, 960], [1066, 760], [1010, 470], [930, 250], [700, 205], [380, 260], [300, 420]], W * 1.3, CHALK.white, 0.75)
  if (fine) {
    solid([[1018, 700], [1070, 690], [1030, 470], [984, 480]], 0.08, W * 0.8, CHALK.white, true)
    for (let i = 1; i < 9; i++) open([[1018 - i * 3.6, 700 - i * 24], [1070 - i * 4.4, 690 - i * 24]], W * 0.5, CHALK.white, 0.7)
  }

  // rear guard, lamp
  solid([[300, 700], [150, 742], [-40, 748], [-200, 670], [-318, 520], [-372, 384], [-338, 378], [-282, 490], [-170, 622], [-30, 690], [120, 690], [250, 640]], 0.5, W, CHALK.white, false, CHALK.dust)
  solid([[-196, 742], [-150, 762], [-118, 730], [-166, 700]], 0.5, W * 0.9, CHALK.pink)
  if (fine) solid([[-388, 470], [-350, 486], [-338, 452], [-376, 440]], 0.4, W * 0.8, CHALK.pink)

  // engine: cases, leaning cylinders with fins
  solid([[420, 480], [520, 535], [700, 560], [900, 540], [952, 420], [900, 290], [700, 232], [500, 250], [410, 340]], 0.1)
  solid([[690, 556], [912, 548], [962, 772], [742, 790]], 0.06, W, CHALK.white, true)
  for (let i = 1; i < (fine ? 9 : 4); i++) {
    const t = i / (fine ? 9 : 4)
    open([[682 + 52 * t, 556 + 232 * t], [920 + 50 * t, 548 + 224 * t]], W * 0.7, CHALK.white, 0.85)
  }
  solid([[738, 786], [966, 768], [976, 818], [950, 846], [764, 858], [736, 832]], 0.35)
  solid([[560, 770], [560, 690], [690, 690], [742, 730], [742, 790], [690, 800]], 0.3, W * 0.9)
  ring(606, 388, 142, W, CHALK.white, 1, 0.14)
  if (fine) {
    ring(606, 388, 124, W * 0.6, CHALK.white, 0.7)
    ring(606, 388, 56, W * 0.8, CHALK.white, 0.9)
    ring(836, 396, 62, W * 0.8, CHALK.white, 0.9, 0.08)
  }

  // tank, seats, side cover
  solid([[222, 690], [300, 704], [520, 716], [566, 668], [520, 520], [440, 440], [352, 470], [262, 590]], 0.42, W, CHALK.white, false, CHALK.dust)
  solid([[566, 836], [470, 768], [360, 752], [262, 776], [196, 856], [176, 842], [206, 744], [320, 690], [540, 706], [590, 760]], 0.2)
  solid([[-64, 768], [-52, 806], [60, 838], [190, 850], [210, 822], [90, 778]], 0.2)
  solid([[572, 800], [600, 900], [690, 996], [824, 1046], [962, 1040], [1052, 984], [1084, 900], [1068, 826], [960, 800], [760, 782]], 0.5, W * 1.1, CHALK.white, false, CHALK.dust)
  if (fine) {
    open([[650, 908], [742, 980], [860, 1012], [960, 1004]], W * 1.5, CHALK.blue, 0.9)
    open([[620, 838], [800, 822], [1010, 846]], W * 0.6, CHALK.white, 0.6)
    ring(902, 1046, 34, W * 0.8, CHALK.white, 0.9, 0.3)
  }

  // crash guard
  open([[742, 846], [700, 800], [706, 700], [800, 636], [960, 650], [1044, 700], [1066, 800], [1000, 846], [742, 846]], W * (fine ? 2.4 : 1.2), CHALK.white, 0.95)

  // twin shock
  const sx = (t: number) => 150 - 158 * t
  const sy = (t: number) => 690 - 322 * t
  open([[sx(0), sy(0)], [sx(1), sy(1) + squat * 0.9]], W * 1.4)
  const coils = fine ? 9 : 4
  for (let i = 1; i < coils; i++) {
    const t = 0.16 + (0.62 * i) / coils
    open([[sx(t) - 36, sy(t) + 6], [sx(t) + 36, sy(t) + 26]], W * 0.8)
  }

  // exhaust: header, pipe, long silencer
  solid([[952, 700], [1012, 640], [1032, 500], [990, 330], [890, 212], [740, 176], [560, 186], [330, 246], [200, 286], [200, 246], [330, 200], [560, 136], [760, 122], [930, 164], [1040, 300], [1080, 500], [1052, 660], [980, 740]], 0.45)
  solid([[214, 312], [60, 330], [-250, 338], [-322, 322], [-322, 226], [-250, 214], [60, 212], [214, 232]], 0.5, W * 1.1)
  if (fine) {
    open([[20, 318], [-240, 326]], W * 1.2, CHALK.blue, 0.8)
    ring(-322, 274, 30, W * 0.7, CHALK.white, 0.8)
  }
  // peg and stand
  open([[820, 262], [930, 268]], W * 2)
  if (!rider && fine) open([[640, 190], [690, 90], [800, 6]], W * 1.6)

  // headlamp
  solid([[1204, 1040], [1216, 900], [1300, 872], [1336, 966], [1300, 1060]], 0.35)
  c.beginPath()
  c.ellipse(1322, 966, 40, 98, -0.04, 0, 7)
  knock()
  c.fillStyle = CHALK.lamp
  c.globalAlpha = 0.25 + 0.75 * Math.min(1, lamp)
  c.fill()
  line(W, lamp > 0.1 ? CHALK.lamp : CHALK.white)
  c.stroke()

  // bars, grip, mirror
  open([[1150, 1050], [1160, 1120], [1096, 1160], [1010, 1130]], W * 1.5)
  open([[1040, 1142], [930, 1096]], W * (fine ? 3.4 : 2.2))
  open([[1076, 1156], [1070, 1196]], W * 0.9)
  c.beginPath()
  c.ellipse(1066, 1236, 34, 44, 0.3, 0, 7)
  knock()
  line(W)
  c.stroke()

  if (rider) {
    // boot and leg, body, arm, helmet
    solid([[330, 880], [430, 790], [640, 800], [860, 870], [872, 938], [780, 968], [560, 930], [400, 960]], 0.2)
    solid([[790, 950], [874, 930], [930, 640], [936, 400], [862, 390], [812, 620], [766, 830]], 0.2)
    solid([[852, 404], [940, 404], [960, 340], [1042, 300], [1040, 262], [848, 262]], 0.55)
    solid([[300, 850], [262, 1060], [300, 1290], [400, 1390], [520, 1380], [580, 1290], [566, 1100], [520, 900], [420, 824]], 0.14, W * 1.1)
    solid([[420, 1330], [500, 1350], [640, 1210], [760, 1140], [960, 1150], [964, 1088], [760, 1046], [600, 1090], [470, 1200]], 0.24)
    solid([[930, 1160], [1006, 1158], [1010, 1092], [934, 1086]], 0.6, W * 0.9)
    solid([[428, 1470], [420, 1590], [490, 1682], [610, 1690], [690, 1620], [708, 1510], [700, 1426], [610, 1392], [500, 1400]], 0.16, W * 1.15)
    solid([[566, 1596], [640, 1610], [700, 1570], [704, 1506], [600, 1494], [560, 1530]], 0.55, W * 0.9, CHALK.blue)
  }
  c.restore()
  c.restore()
  c.globalAlpha = 1
}

/** Headlamp centre relative to the origin, in millimetres. */
export const LAMP: P = [1352, 966]
