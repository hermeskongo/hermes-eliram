import { serve } from '../../server/pages'
import { site } from '../../server/site'

export const onRequest = serve(site)
