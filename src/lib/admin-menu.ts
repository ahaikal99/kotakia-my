import {
  CalendarCheck,
  CreditCard,
  FolderTree,
  Images,
  LayoutDashboard,
  LayoutTemplate,
  MailOpen,
  MessageSquareHeart,
  Music,
  Package,
  PenTool,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Type,
  Users,
  type LucideIcon,
} from "lucide-react";

export type MenuItem = {
  label: string;
  icon: LucideIcon;
  href?: string; // hanya item yang dah siap ada href
  badge?: string;
};

export type MenuGroup = { title: string; items: MenuItem[] };

export const adminMenu: MenuGroup[] = [
  {
    title: "Utama",
    items: [{ label: "Dashboard", icon: LayoutDashboard, href: "/admin" }],
  },
  {
    title: "Studio Design",
    items: [
      { label: "Editor Design", icon: PenTool, href: "/admin/editor", badge: "Baru" },
      { label: "Template", icon: LayoutTemplate, href: "/admin/template" },
      { label: "Kategori", icon: FolderTree, href: "/admin/kategori" },
      { label: "Aset & Gambar", icon: Images, href: "/admin/aset" },
      { label: "Font", icon: Type, href: "/admin/font" },
      { label: "Lagu", icon: Music, href: "/admin/lagu" },
    ],
  },
  {
    title: "Jualan",
    items: [
      { label: "Pesanan", icon: ShoppingBag, href: "/admin/pesanan", badge: "4" },
      { label: "Pakej & Harga", icon: Package, href: "/admin/pakej" },
      { label: "Pembayaran", icon: CreditCard, href: "/admin/pembayaran" },
    ],
  },
  {
    title: "Pelanggan",
    items: [
      { label: "Senarai Pelanggan", icon: Users, href: "/admin/pelanggan" },
      { label: "Kad Aktif", icon: MailOpen, href: "/admin/kad-aktif" },
      { label: "RSVP", icon: CalendarCheck, href: "/admin/rsvp" },
      { label: "Ucapan Tetamu", icon: MessageSquareHeart, href: "/admin/ucapan", badge: "2" },
    ],
  },
  {
    title: "Sistem",
    items: [
      { label: "Pentadbir", icon: ShieldCheck, href: "/admin/pentadbir" },
      { label: "Tetapan", icon: Settings, href: "/admin/tetapan" },
    ],
  },
];
