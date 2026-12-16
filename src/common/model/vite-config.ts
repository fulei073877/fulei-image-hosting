export declare type Recordable<T = any> = Record<string, T>

export declare interface ViteEnv {
  VITE_USE_PWA?: boolean // 是否启用 PWA
  VITE_CLIENT_ID?: string // Fulei GitHub APP Client ID
  VITE_REDIRECT_URI?: string // Fulei GitHub APP Callback URL
  VITE_AUTHORIZE_URI?: string // GitHub Authorize URI
  VITE_AUTHORIZE_API?: string // 授权换 Token 的后端接口
  VITE_INSTALL_URL?: string
  VITE_INSTALL_URL_USER?: string
}
