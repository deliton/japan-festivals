import Link from "next/link";
import { Icon } from "../ui/icon";
import styles from "./areas.module.css";

export function MoreLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={styles.more} prefetch={false}>
      <span>{label}</span>
      <Icon name="next" size={18} />
    </Link>
  );
}
