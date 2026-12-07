import { Schema } from "../util.js";

import Base from "./Base.js";

import type { TagAutocomplete as TagAutocompleteData } from "e621-openapi/types";

interface TagAutocomplete extends TagAutocompleteData {}
/** @category Models */
@Schema("TagAutocomplete")
class TagAutocomplete extends Base<TagAutocompleteData> {}

export default TagAutocomplete;
