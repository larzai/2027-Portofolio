declare module "@rifaldosaputra/lycaxia-popup" {
  export interface LypInfoOptions {
    Mess?: string;
    Title?: string;
    [key: string]: unknown;
  }

  export interface LycaxiaPopupApi {
    styles: (name?: string) => void;
    viewImg: (target: HTMLImageElement | string) => void;
    info: (options: LypInfoOptions | string) => void;
    [key: string]: unknown;
  }

  const lyp: LycaxiaPopupApi;
  export default lyp;
}
