import {
  Columns2,
  Warehouse,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Camera,
  Scan,
  DoorOpen,
  Plus,
  Minus,
  Rotate3D,
  RotateCcw,
  Undo2,
  Redo2,
  Maximize,
  Minimize,
  Orbit,
  CarFront,
  Palette,
  Disc3,
  Lightbulb,
  Layers,
  SlidersHorizontal,
  Gauge,
  Armchair,
  Sun,
  Box,
  Settings2,
  X,
  Check,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Move3d,
  PanelTop,
  Grid2x2,
  Sparkles,
  PaintBucket,
  Car,
  Wind,
  ChevronsUpDown,
  Focus,
  CircleHelp,
} from 'lucide'
const icons = {
  compare: Columns2,
  garage: Warehouse,
  save: Bookmark,
  up: ChevronUp,
  down: ChevronDown,
  camera: Camera,
  views: Scan,
  open: DoorOpen,
  plus: Plus,
  minus: Minus,
  spin: Rotate3D,
  reset: RotateCcw,
  undo: Undo2,
  redo: Redo2,
  expand: Maximize,
  contract: Minimize,
  orbit: Orbit,
  body: CarFront,
  paint: Palette,
  wheels: Disc3,
  lights: Lightbulb,
  carbon: Layers,
  suspension: SlidersHorizontal,
  engine: Gauge,
  seats: Armchair,
  ambient: Sun,
  box: Box,
  tuning: Settings2,
  x: X,
  check: Check,
  trash: Trash2,
  arrow: ArrowRight,
  back: ArrowLeft,
  move: Move3d,
  cockpit: PanelTop,
  grid: Grid2x2,
  decor: Sparkles,
  bucket: PaintBucket,
  ext: Car,
  wind: Wind,
  select: ChevronsUpDown,
  focus: Focus,
  help: CircleHelp,
}
export function icon(name, n = 19) {
  const shapes = icons[name].map(
    ([tag, attr]) =>
      '<' +
      tag +
      ' ' +
      Object.entries(attr)
        .map(([k, v]) => k + '="' + v + '"')
        .join(' ') +
      ' />',
  )
  return (
    '<svg aria-hidden="true" width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    shapes.join('') +
    '</svg>'
  )
}
