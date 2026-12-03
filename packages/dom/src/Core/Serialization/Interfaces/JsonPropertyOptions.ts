
export interface JsonPropertyOptions {
    type?: new (...args: any[]) => any;
    converter?: (json: any) => new (...args: any[]) => any;
    /** Reads an array item that fails to deserialize, instead of failing the whole document. */
    fallback?: (json: any, error: unknown) => any;
}
