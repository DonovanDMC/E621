import {
    tagImplications_approve,
    tagImplicationRequests_check,
    tagImplicationRequests_create,
    tagImplications_update,
    tagImplications_show,
    tagImplications_destroy,
    tagImplications_index,
    tagImplications_undo,
} from "e621-openapi/sdk";
import { type TagImplicationRequestsCheckResponses, type TagImplicationsUpdateData, type TagImplicationRequestsCreateData, type TagImplicationsIndexData } from "e621-openapi/types";

import TagImplication from "../models/TagImplication.js";
import { GetResponse, OperationID, prefixKeys, type TransformDataBodyToOptions, type TransformDataQueryToOptions } from "../util.js";

import Base from "./Base.js";

/** @category Modules/Types */
export interface CreateTagImplicationOptions extends TransformDataBodyToOptions<TagImplicationRequestsCreateData> {}
/** @category Modules/Types */
export interface UpdateTagImplicationOptions extends TransformDataBodyToOptions<TagImplicationsUpdateData> {}
/** @category Modules/Types */
export interface SearchTagImplicationsOptions extends TransformDataQueryToOptions<TagImplicationsIndexData> {}
/** @category Modules/Types */
export interface TagImplicationRequestCheckResponse extends GetResponse<TagImplicationRequestsCheckResponses, 200> {}

/** @category Modules */
export default class TagImplications extends Base {
    static readonly moduleKey = "tagImplications" as const;
    @OperationID("tag_implications#approve")
    async approve(id: number): Promise<null> {
        return tagImplications_approve({
            client: this.client,
            path: { id },
        }).then(res => this._handleResponse(res, 204, true));
    }

    /** Checks a request before it's made, without creating anything. */
    @OperationID("tag_implication_requests#check")
    async check(antecedentName: string, consequentName: string): Promise<TagImplicationRequestCheckResponse> {
        return tagImplicationRequests_check({
            client: this.client,
            query: { antecedent_name: antecedentName, consequent_name: consequentName },
        }).then(res => this._handleResponse(res, 200, true));
    }

    @OperationID("tag_implication_requests#create")
    async create(options: CreateTagImplicationOptions): Promise<string> {
        return tagImplicationRequests_create({
            client: this.client,
            body: prefixKeys(options, "tag_implication_request"),
            redirect: "manual",
        }).then(res => this._handleResponse(res, 302, true));
    }

    @OperationID("tag_implications#show")
    async get(id: number): Promise<TagImplication | null> {
        return tagImplications_show({
            client: this.client,
            path: { id },
        }).then(res => this._handleResponse(res, 200, false, TagImplication));
    }

    @OperationID("tag_implications#destroy")
    async reject(id: number): Promise<null> {
        return tagImplications_destroy({
            client: this.client,
            path: { id },
        }).then(res => this._handleResponse(res, 204, true));
    }

    @OperationID("tag_implications#index")
    async search(options?: SearchTagImplicationsOptions): Promise<Array<TagImplication>> {
        return tagImplications_index({
            client: this.client,
            query: prefixKeys(options, "search", ["limit", "page"]),
        }).then(res => this._handleResponse(res, 200, true, TagImplication));
    }

    @OperationID("tag_implications#undo")
    async undo(id: number): Promise<null> {
        return tagImplications_undo({
            client: this.client,
            path: { id },
        }).then(res => this._handleResponse(res, 204, true));
    }

    @OperationID("tag_implications#update")
    async update(id: number, options: UpdateTagImplicationOptions): Promise<null> {
        return tagImplications_update({
            client: this.client,
            path: { id },
            body: prefixKeys(options, "tag_implication"),
        }).then(res => this._handleResponse(res, 204, true));
    }
}
