import { Head, Html, Main, NextScript } from "next/document";

// Apply the saved theme before the browser paints the page.
const initTheme = `
  try {
    if (localStorage.getItem("deadbrain.theme") === "dark") {
      document.documentElement.dataset.theme = "dark";
    }
  } catch {}
`;

export default function Document() {
  return (
    <Html lang="vi">
      <Head>
        <script dangerouslySetInnerHTML={{ __html: initTheme }} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
