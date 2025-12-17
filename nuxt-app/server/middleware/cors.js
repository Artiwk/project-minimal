import { getRequestHeaders, setHeader, getMethod, setResponseStatus } from 'h3'

export default defineEventHandler((event) => {
  const headers = getRequestHeaders(event) || {}
  const origin = headers.origin || '*'

  // Reflect the request origin so credentials can be used in dev.
  setHeader(event, 'Access-Control-Allow-Origin', origin)
  setHeader(event, 'Access-Control-Allow-Credentials', 'true')
  setHeader(event, 'Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS')

  const reqHeaders = headers['access-control-request-headers'] || 'Content-Type, Accept, Authorization, X-Requested-With'
  setHeader(event, 'Access-Control-Allow-Headers', reqHeaders)

  // Short-circuit preflight requests
  if (getMethod(event) === 'OPTIONS') {
    setResponseStatus(event, 204)
    return ''
  }
})
