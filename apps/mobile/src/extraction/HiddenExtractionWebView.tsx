import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { WEBVIEW_HEURISTIC_SCRIPT } from "./webviewHeuristicScript";

interface Props {
  url: string | null;
  onMessage: (event: WebViewMessageEvent, sourceUrl: string) => void;
  onError: () => void;
}

/** Renders nothing visible — a 0x0 WebView used purely to parse a page's DOM. */
export function HiddenExtractionWebView({ url, onMessage, onError }: Props) {
  if (!url) return null;

  return (
    <WebView
      source={{ uri: url }}
      style={{ width: 0, height: 0 }}
      injectedJavaScript={WEBVIEW_HEURISTIC_SCRIPT}
      onMessage={(event) => onMessage(event, url)}
      onError={onError}
      onHttpError={onError}
    />
  );
}
