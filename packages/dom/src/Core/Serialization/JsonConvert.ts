import 'reflect-metadata';
import { constructFromJson, JsonConstructor } from './JsonConstruction';
import { Reflection } from "./Utilities/Reflection";
import { JsonRecord } from "./Interfaces/JsonRecord";
import { PrimitiveArray } from "./Interfaces/PrimitiveArray";
import { JsonPropertyOptions } from './Interfaces/JsonPropertyOptions';
import { UnsupportedVisualization } from '../../Visualizations/UnsupportedVisualization';

/**
 * A method a type can define to finish reading its JSON once its properties are read: to read wire keys it doesn't model
 * as properties, such as legacy keys, adjust what was read, or load a missing key with another value than its property's initializer.
 */
export const readUnmodeledJson = Symbol("readUnmodeledJson");

export class JsonConvert {

    static deserialize<T>(json: string, type: JsonConstructor<T>): T {
        const object = JSON.parse(json);
        return this.deserializeObject(object, type);
    }

    static deserializeObject<T>(jsonObject: Record<string, any>, type: JsonConstructor<T>): T {
        const instance: any = constructFromJson(type);
        const propertyKeys = Reflection.getPropertyKeys(type.prototype);

        for (const key of propertyKeys) {
            const jsonName = Reflection.getJsonPropertyName(instance, key) || key;

            if (jsonObject.hasOwnProperty(jsonName)) {
                const value = jsonObject[jsonName];
                const propertyOptions = Reflection.getJsonPropertyOptions(instance, key);
                let propertyType = propertyOptions && propertyOptions.type ? propertyOptions.type : type;

                if (value === null) {
                    instance[key] = null;
                } else if (propertyType === JsonRecord) {
                    instance[key] = this.deserializeJsonRecord(value);
                } else if (propertyType === PrimitiveArray) {
                    instance[key] = this.deserializePrimitiveArray(value);
                } else if (Array.isArray(value)) {
                    instance[key] = this.deserializeArray(value, propertyOptions, propertyType);
                } else if (typeof value === "object") {
                    instance[key] = this.deserializeValue(value, propertyOptions, propertyType);
                } else {
                    instance[key] = value;
                }
            }
        }

        instance[readUnmodeledJson]?.(jsonObject);
        return instance;
    }

    static deserializeJsonRecord(value: any) {
        return Array.isArray(value) ? value.reduce((obj, item) => ({ ...obj, [item.key]: item.value }), {}) : value;
    }

    static deserializePrimitiveArray(value: any) {
        return Array.isArray(value) ? [...value] : value;
    }

    static deserializeArray(value: any, propertyOptions: JsonPropertyOptions, type: JsonConstructor) {
        return value.map((item: any) => {
            // Like Reveal.Sdk.Dom, only an object can be kept as read; anything else still fails the document.
            if (!propertyOptions?.fallback || item === null || typeof item !== "object" || Array.isArray(item)) {
                return this.deserializeValue(item, propertyOptions, type);
            }
            try {
                return this.deserializeValue(item, propertyOptions, type);
            } catch (error) {
                return propertyOptions.fallback(JSON.parse(JSON.stringify(item)), error);
            }
        }).filter((item: any) => item !== undefined); // an item the converter skipped
    }

    static deserializeValue(value: any, propertyOptions: JsonPropertyOptions, type: JsonConstructor) {
        if (propertyOptions && propertyOptions.converter) {
            const converted = propertyOptions.converter(value);
            if (converted === undefined) return undefined;
            type = converted;
        }
        return this.deserializeObject(value, type);
    }

    static serialize(value: object) {
        const jsonObject = this.serializeObject(value);
        return JSON.stringify(jsonObject, undefined, 4);
    }

    static serializeObject(instance: any): Record<string, any> {
        if (instance instanceof UnsupportedVisualization) {
            return JSON.parse(JSON.stringify(instance.json));
        }

        const json: Record<string, any> = {};

        // Starting with the instance itself, then move up the prototype chain.
        let currentObject: any = instance;
        while (currentObject && currentObject.constructor.name !== "Object") {
            const propertyKeys = Reflection.getPropertyKeys(currentObject);

            for (const key of propertyKeys) {
                const jsonName = Reflection.getJsonPropertyName(currentObject, key) || key;

                if (json[jsonName] === undefined) { // Avoid overriding if a derived class already set it
                    const value = instance[key];
                    const propertyOptions = Reflection.getJsonPropertyOptions(currentObject, key);

                    if (value !== undefined) {
                        if (Array.isArray(value)) {
                            if (propertyOptions?.type === PrimitiveArray) {
                                json[jsonName] = [...value];
                            } else {
                                json[jsonName] = value.map(item => this.serializeObject(item));
                            }
                        } else if (typeof value === "object" && value !== null) {
                            // Check if it's a Record<string, any> type
                            if (propertyOptions?.type === JsonRecord) {
                                json[jsonName] = { ...value }; // Directly copy the values of the record
                            } else {
                                json[jsonName] = this.serializeObject(value);
                            }
                        } else {
                            json[jsonName] = value;
                        }
                    }
                }
            }

            currentObject = Object.getPrototypeOf(currentObject);
        }

        return json;
    }
}