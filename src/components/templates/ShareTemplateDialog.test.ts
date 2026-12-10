import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'

import ShareTemplateDialog from './ShareTemplateDialog.vue'

const ShareEntityDialogStub = {
  name: 'ShareEntityDialog',
  template: '<div />',
  props: ['modelValue', 'entityId', 'ownerUserId', 'entityType', 'entityName'],
  emits: ['update:modelValue', 'shared'],
}

describe('ShareTemplateDialog', () => {
  it('shares the template through ShareEntityDialog and forwards its events', async () => {
    const wrapper = mount(ShareTemplateDialog, {
      props: { templateId: 'template-1', ownerUserId: 'owner-1', modelValue: true },
      global: { stubs: { ShareEntityDialog: ShareEntityDialogStub } },
    })

    const dialog = wrapper.findComponent({ name: 'ShareEntityDialog' })
    expect(dialog.props()).toMatchObject({
      modelValue: true,
      entityId: 'template-1',
      ownerUserId: 'owner-1',
      entityType: 'template',
      entityName: 'Template',
    })

    await dialog.vm.$emit('update:modelValue', false)
    await dialog.vm.$emit('shared')

    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
    expect(wrapper.emitted('shared')).toHaveLength(1)
  })
})
