import { mount } from '@vue/test-utils'
import { it, expect } from 'vitest'
import UserAvatar from './UserAvatar.vue'

const createWrapper = (props: {
  avatarUrl: string | undefined
  nameInitial: string | undefined
  size?: string
}) => {
  return mount(UserAvatar, {
    props,
    global: {
      stubs: {
        QAvatar: {
          template:
            '<div class="q-avatar" :size="size" :color="color" :text-color="textColor"><slot /></div>',
          props: ['size', 'color', 'textColor'],
        },
        QImg: {
          template:
            '<div class="q-img" :src="src" data-test="q-img" @error="$emit(\'error\')"></div>',
          props: ['src', 'ratio', 'noSpinner', 'referrerpolicy', 'crossorigin'],
          emits: ['error'],
        },
      },
    },
  })
}
it('renders QImg when avatarUrl is provided and no image error', () => {
  const wrapper = createWrapper({
    avatarUrl: 'http://example.com/avatar.png',
    nameInitial: 'A',
  })

  expect(wrapper.find('[data-test="q-img"]').exists()).toBe(true)
  expect(wrapper.find('.q-img').attributes('src')).toBe('http://example.com/avatar.png')
})

it('renders q-avatar with initial when image error occurs', async () => {
  const wrapper = createWrapper({
    avatarUrl: 'http://example.com/avatar.png',
    nameInitial: 'A',
  })

  expect(wrapper.find('[data-test="q-img"]').exists()).toBe(true)

  await wrapper.find('.q-img').trigger('error')
  expect(wrapper.find('[data-test="q-img"]').exists()).toBe(false)

  const qAvatars = wrapper.findAll('.q-avatar')
  expect(qAvatars[0]?.text()).toBe('A')
})

it('applies the size prop, defaulting to 40px and a ? initial', () => {
  const wrapper = createWrapper({
    avatarUrl: undefined,
    nameInitial: undefined,
  })

  const qAvatar = wrapper.find('.q-avatar')

  expect(qAvatar.text()).toBe('?')
  expect(qAvatar.attributes('size')).toBe('40px')

  const sized = createWrapper({ avatarUrl: undefined, nameInitial: 'A', size: '50px' })
  expect(sized.find('.q-avatar').attributes('size')).toBe('50px')
})

it('falls back to the initial when avatarUrl is removed', async () => {
  const wrapper = createWrapper({
    avatarUrl: 'http://example.com/avatar.png',
    nameInitial: 'A',
  })

  expect(wrapper.find('[data-test="q-img"]').exists()).toBe(true)

  await wrapper.setProps({
    avatarUrl: undefined,
  })

  expect(wrapper.find('[data-test="q-img"]').exists()).toBe(false)

  const qAvatar = wrapper.find('.q-avatar')
  expect(qAvatar.text()).toBe('A')
})
