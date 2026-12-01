import { inject } from "vue";

import {
  appDeleteTagsKey,
  appReFocusKey,
  logKey,
} from "../../../../injectionKeys";
import type { TagValueProps } from "./types";

export default function useDelete(props: Readonly<TagValueProps>) {
  const tag = props.tag;
  // ============== INJECT ================

  const appDeleteTags = inject(appDeleteTagsKey)!;

  const appReFocus = inject(appReFocusKey)!;

  const log = inject(logKey)!;

  // ============== METHODS ==============

  const deleteTag = (where = "", reason = "") => {
    log(
      `tag value deleteTag`,
      `method available${where != "" ? ", called by " + where : ""}
      ${reason != "" ? ", " + reason : ""}`
    );
    appDeleteTags([tag.index]);
    appReFocus();
  };

  return {
    deleteTag,
  };
}
