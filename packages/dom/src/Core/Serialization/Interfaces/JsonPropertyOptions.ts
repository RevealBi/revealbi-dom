
export interface JsonPropertyOptions {
    type?: new (...args: any[]) => any;
    /** Picks the type to read the value as. Returning undefined skips the value: the property is left unset, and an array leaves the item out. */
    converter?: (json: any) => (new (...args: any[]) => any) | undefined;
    /** Reads an array item that fails to deserialize, instead of failing the whole document. */
    fallback?: (json: any, error: unknown) => any;
}
