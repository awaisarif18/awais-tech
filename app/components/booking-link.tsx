import { appointmentUrl } from "../content/profile";
import { LinkPreview } from "./aceternity/link-preview";
import { NoiseBackground } from "./aceternity/noise-background";

/** Kept apart from the footer, so pages without this button don't download its moving background. */
export function BookingLink() {
  return <LinkPreview className="action action--primary" url={appointmentUrl} title="Google Calendar appointment"><NoiseBackground primary />Book a Discovery Call</LinkPreview>;
}
