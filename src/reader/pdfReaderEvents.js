let openHandler = null;

export function registerPdfReader(handler) {
  openHandler = handler;

  return () => {
    if (openHandler === handler) {
      openHandler = null;
    }
  };
}

export function requestPdfReader(book) {
  if (!openHandler) {
    throw new Error("PDF reader is not ready.");
  }

  openHandler(book);
}
