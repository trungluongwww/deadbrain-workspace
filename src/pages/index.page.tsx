import { assets } from "@/config/navigation";
export function getServerSideProps() {
  return { redirect: { destination: assets.href, permanent: false } };
}
export default function Home() {
  return null;
}
