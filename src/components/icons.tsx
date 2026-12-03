/* Interface icons: Lucide, at one size and stroke weight so navigation,
   buttons and labels read as a set. The illustrated icons (subjects, the
   flame, the trophy) are drawn in Art.tsx. */

import type { ComponentType } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Download,
  ExternalLink,
  FileText,
  Files,
  GalleryVerticalEnd,
  House,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  Menu,
  Minus,
  Monitor,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  Settings,
  ShoppingBag,
  Shuffle,
  SquareCheck,
  Sun,
  Target,
  Trash2,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
  type LucideProps,
} from 'lucide-react'

export interface IconProps {
  size?: number
  className?: string
}

function make(Icon: ComponentType<LucideProps>) {
  return function AppIcon({ size = 16, className }: IconProps) {
    return <Icon size={size} strokeWidth={1.75} className={className} aria-hidden="true" />
  }
}

export const IconHome = make(House)
export const IconSubjects = make(LayoutGrid)
export const IconChart = make(ChartColumn)
export const IconSearch = make(Search)
export const IconSettings = make(Settings)
export const IconBell = make(Bell)
export const IconCards = make(GalleryVerticalEnd)
export const IconQuiz = make(SquareCheck)
export const IconExam = make(FileText)
export const IconPapers = make(Files)
export const IconTarget = make(Target)
export const IconPlus = make(Plus)
export const IconArrowRight = make(ArrowRight)
export const IconSun = make(Sun)
export const IconMoon = make(Moon)
export const IconMonitor = make(Monitor)
export const IconUser = make(User)
export const IconTrophy = make(Trophy)
export const IconBag = make(ShoppingBag)
export const IconLogOut = make(LogOut)
export const IconMail = make(Mail)
export const IconRefresh = make(RefreshCw)
export const IconReturn = make(CornerDownLeft)
export const IconZap = make(Zap)
export const IconArrowLeft = make(ArrowLeft)
export const IconCheck = make(Check)
export const IconChevronLeft = make(ChevronLeft)
export const IconChevronRight = make(ChevronRight)
export const IconMenu = make(Menu)
export const IconReview = make(Repeat)
export const IconShuffle = make(Shuffle)
export const IconClose = make(X)
export const IconEdit = make(Pencil)
export const IconChevronDown = make(ChevronDown)
export const IconLock = make(Lock)
export const IconTrash = make(Trash2)
export const IconDownload = make(Download)
export const IconExternal = make(ExternalLink)
export const IconMinus = make(Minus)
export const IconSoundOn = make(Volume2)
export const IconSoundOff = make(VolumeX)
