import Image from "next/image";

// The PNG has a black margin around the icon; .brand-logo crops it off.
// alt is empty because the "FinSight AI" wordmark always sits beside it.
export default function BrandLogo() {
  return (
    <span className="brand-logo">
      <Image src="/finsight-logo.png" alt="" width={36} height={36} loading="eager" />
    </span>
  );
}
