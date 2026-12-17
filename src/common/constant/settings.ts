/**
 * 新建目录时最大的目录层级数
 */
export const NEW_DIR_COUNT_MAX: number = 5

/**
 * 允许上传图片的最大尺寸
 */
export const IMG_UPLOAD_MAX_SIZE: number = 30 // MB

/**
 * 一次最多同时选择的图片数量
 * 每张图都会转成 base64 常驻内存并在列表里渲染，数量过多会直接撑爆浏览器渲染进程
 */
export const IMG_SELECT_MAX_COUNT: number = 50

/**
 * 批量上传每批的图片数量
 * 每批独立走「blob → tree → commit → 更新分支」，
 * 批与批之间互不影响，某一批失败不会把已成功的批次一起作废
 */
export const UPLOAD_BATCH_SIZE: number = 25

/**
 * 单批内并行上传 blob 的并发数（太高容易触发 GitHub 的二级限流）
 */
export const UPLOAD_BLOB_CONCURRENCY: number = 3

/**
 * 单张图片 blob 上传失败后的重试次数
 */
export const UPLOAD_BLOB_RETRY: number = 2

/**
 * 单批 commit 失败后的重试次数
 */
export const UPLOAD_COMMIT_RETRY: number = 2

/**
 * 图片重命名最大长度
 */
export const RENAME_MAX_LENGTH: number = 18

/**
 * GitHub APP 授权 Token 过期时间（5 天）
 */
export const GITHUB_AUTHORIZE_EXPIRE: number = 5 * 24 * 60 * 60 * 1000
