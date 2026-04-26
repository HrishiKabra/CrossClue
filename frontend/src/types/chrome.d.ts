declare const chrome: {
  runtime: {
    sendMessage: (message: unknown) => void;
    onMessage: {
      addListener: (listener: (...args: any[]) => void) => void;
      removeListener: (listener: (...args: any[]) => void) => void;
    };
  };
  tabs: {
    query: (queryInfo: unknown, callback: (tabs: Array<{ id?: number }>) => void) => void;
    sendMessage: (tabId: number, message: unknown) => void;
  };
};
