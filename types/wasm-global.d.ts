declare namespace WebAssembly {
  interface WebAssemblyInstantiatedSource {
    instance: Instance;
    module: Module;
  }

  interface Instance {
    readonly exports: Exports;
  }

  interface Module {
    readonly customSections: ArrayBuffer[];
    readonly exports: ModuleExportDescriptor[];
    readonly imports: ModuleImportDescriptor[];
  }

  interface ModuleExportDescriptor {
    name: string;
    kind: ImportExportKind;
  }

  interface ModuleImportDescriptor {
    module: string;
    name: string;
    kind: ImportExportKind;
  }

  type ImportExportKind = 'function' | 'table' | 'memory' | 'global';

  interface Exports {
    [key: string]: any;
  }

  interface Memory {
    readonly buffer: ArrayBuffer;
    grow(delta: number): number;
  }

  function instantiate(
    bytes: BufferSource,
    importObject?: object
  ): Promise<WebAssemblyInstantiatedSource>;

  function instantiate(
    moduleObject: Module,
    importObject?: object
  ): Promise<Instance>;

  function compile(bytes: BufferSource): Promise<Module>;

  function validate(bytes: BufferSource): boolean;
}

declare var WebAssembly: {
  instantiate: typeof WebAssembly.instantiate;
  compile: typeof WebAssembly.compile;
  validate: typeof WebAssembly.validate;
  Module: typeof WebAssembly.Module;
  Instance: typeof WebAssembly.Instance;
  Memory: typeof WebAssembly.Memory;
};
