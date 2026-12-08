import { injectAppContext } from '../../../../composables/appContext'
import type { TagValueProps } from './types'

export default function useDelete(props: Readonly<TagValueProps>) {
  // ============== INJECT ================

  const app = injectAppContext('v-tag')
  const { log } = app.logger

  // ============== METHODS ==============

  const deleteTag = (where = '', reason = '') => {
    log(
      `tag value deleteTag`,
      `method available${where != '' ? ', called by ' + where : ''}
      ${reason != '' ? ', ' + reason : ''}`
    )
    app.actions.deleteTags([props.tag.id])
    app.actions.refocus()
  }

  return {
    deleteTag
  }
}
