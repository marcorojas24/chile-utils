import {
  Directive,
  ElementRef,
  Input,
  Renderer2,
  forwardRef,
  inject,
  type OnChanges,
  type SimpleChanges,
} from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';
import { formatRutPartial, maskRut, type RutFormatStyle } from '@planofocal/chile-utils/rut';

/**
 * Input mask for RUT fields. Formats as the user types (`12.345.678-5` by default) while
 * keeping the caret after the character being edited, and writes a normalised value to the
 * form model (`12345678-5` by default). It does not validate: pair it with `chRut` or
 * `rutValidator`.
 *
 * Works with reactive forms (`formControl`, `formControlName`) and `ngModel`.
 *
 * @example <input formControlName="rut" chRutInput chRut />
 * @example <input [(ngModel)]="rut" chRutInput displayStyle="dash" modelStyle="compact" />
 */
@Directive({
  selector: 'input[chRutInput]',
  standalone: true,
  host: {
    '(input)': 'onInput()',
    '(blur)': 'onTouched()',
    '(compositionstart)': 'composing = true',
    '(compositionend)': 'composing = false; onInput()',
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => RutInputDirective),
      multi: true,
    },
  ],
})
export class RutInputDirective implements ControlValueAccessor, OnChanges {
  /** Layout shown in the field. */
  @Input() displayStyle: RutFormatStyle = 'dots';
  /** Layout written to the form model. */
  @Input() modelStyle: RutFormatStyle = 'dash';

  /** @internal */
  composing = false;

  private readonly elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private onChange: (value: string) => void = () => undefined;
  /** @internal */
  onTouched: () => void = () => undefined;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['displayStyle'] && !changes['displayStyle'].firstChange) {
      this.setElementValue(formatRutPartial(this.element.value, { style: this.displayStyle }));
    }
  }

  writeValue(value: unknown): void {
    const text = typeof value === 'string' ? value : '';
    this.setElementValue(formatRutPartial(text, { style: this.displayStyle }));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.renderer.setProperty(this.element, 'disabled', isDisabled);
  }

  /** @internal */
  onInput(): void {
    if (this.composing) return;
    const el = this.element;
    const { value, caret } = maskRut(el.value, el.selectionStart ?? el.value.length, {
      style: this.displayStyle,
    });
    if (el.value !== value) {
      this.setElementValue(value);
      // Only move the caret of the focused field: setting a selection elsewhere can steal
      // focus in some browsers.
      if (el.ownerDocument.activeElement === el) el.setSelectionRange(caret, caret);
    }
    this.onChange(formatRutPartial(value, { style: this.modelStyle }));
  }

  private get element(): HTMLInputElement {
    return this.elementRef.nativeElement;
  }

  private setElementValue(value: string): void {
    this.renderer.setProperty(this.element, 'value', value);
  }
}
