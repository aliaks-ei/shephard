import { defineBoot } from '#q-app'
import { tabPill } from 'src/directives/tab-pill'

export default defineBoot(({ app }) => {
  app.directive('tab-pill', tabPill)
})
