export interface AddWasmExports extends WebAssembly.Exports {
  add: (a: number, b: number) => number;
}

export interface AddWasmInstance {
  exports: AddWasmExports;
}

export type AddFunction = (a: number, b: number) => number;
