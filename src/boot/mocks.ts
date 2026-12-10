import { defineBoot } from '#q-app'
import { enableMocking } from 'src/mocks/enable'

export default defineBoot(async () => {
  await enableMocking()
})
