import { read } from "./database";
export function financeProps() {
  return { props: { workspace: read() } };
}
