import { Injectable } from '@nestjs/common';

/** Stand-in for the external translation service: texts come back unchanged until a real one is connected. */
@Injectable()
export class TranslationService {
  public translateAll(texts: string[]): string[] {
    return texts;
  }

  public translateOne(text: string): string {
    return text;
  }
}
