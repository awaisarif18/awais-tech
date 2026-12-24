import { bio, experience } from "../../content/profile";
import { Camera } from "./camera/camera";
import camera from "./camera/camera.module.css";
import styles from "./home.module.css";

export function Experience() {
  return (
    <section className={styles.experience} id="experience" aria-labelledby="experience-title" data-sky="predawn" data-time="05:50" data-end="06:08">
      <Camera
        title={<h2 id="experience-title">Experience</h2>}
        shots={[
          ...experience.map(({ date, company, role, contribution, scene, stamp }) => ({
            place: scene,
            title: company,
            stamp,
            caption: <><p className={camera.job}>{role}, {date}</p><p>{contribution}</p></>,
          })),
          { place: "photographer" as const, title: "Behind the camera", stamp: "SELF-TIMER", caption: bio.map((line) => <p key={line}>{line}</p>) },
        ]}
      />
    </section>
  );
}
