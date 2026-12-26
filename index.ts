import { registerRootComponent } from "expo";

const MIN_SHELL_WIDTH = 900;

if (process.env.EXPO_PUBLIC_MIPO_PREVIEW === "1") {
  const page = globalThis.window;
  const showsShell = page?.top !== undefined && page.top === page && page.innerWidth >= MIN_SHELL_WIDTH;
  if (showsShell) {
    registerRootComponent(require("./preview/DemoShell").default);
  } else {
    require("./preview/mockApi").installPreviewMode();
    registerRootComponent(require("./App").default);
  }
} else {
  registerRootComponent(require("./App").default);
}
