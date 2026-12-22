import { sectionLinks } from "../content/profile";
import { FloatingNav } from "./aceternity/floating-navbar";
import { BrandLogo } from "./brand-logo";

export function Navigation() {
  return <FloatingNav home={<BrandLogo className="floating-nav-logo" />} links={sectionLinks} />;
}
