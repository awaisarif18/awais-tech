/** Mountain shapes stretched to fill their box. Only decoration, so screen readers skip it. */
export function Ridges({ paths, className }: { paths: { fill: string; d: string }[]; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 2000 1000" preserveAspectRatio="none" aria-hidden="true">
      {paths.map(({ fill, d }) => <path key={fill} fill={fill} d={d} />)}
    </svg>
  );
}
