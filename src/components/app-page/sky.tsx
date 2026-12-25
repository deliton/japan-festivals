import styles from "./hero.module.css";

export function Sky() {
  return (
    <div className={styles.sky} data-slot="fireworks">
      <img src="/art/app-sky.svg" alt="" width={1600} height={1000} />
    </div>
  );
}
