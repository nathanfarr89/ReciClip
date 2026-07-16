interface Props {
  url: string | null;
  onMessage: (event: unknown, sourceUrl: string) => void;
  onError: () => void;
}

/** No web implementation of react-native-webview exists — this tier is a no-op on web. */
export function HiddenExtractionWebView(_props: Props) {
  return null;
}
