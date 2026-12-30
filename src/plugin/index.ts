import type{Context}from'@deepseek-ai/cordis';import{createTools}from'./tools.js';import{openQms}from'./storage.js'
export const name='dsh-qms-capa';export const inject=['tools','storageDomain']
export async function apply(ctx: Context): Promise<void> {
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; uid?: number | null; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const { ncrs, aliases, capas, eightd } = await openQms(ctx)
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const registerTools = () => {
    const disposers = createTools({ ncrs, aliases, capas, eightd }).map((t) => ctx.tools.register(t))
    return () => {
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        if (typeof disposers[i] === 'function') disposers[i]()
      }
    }
  }
  if (typeof ctx.effect === 'function') ctx.effect(registerTools, 'dsh-qms-capa: tools')
  else registerTools()
}
