#import <Foundation/Foundation.h>
#import <PDFKit/PDFKit.h>
#import <CoreGraphics/CoreGraphics.h>
#import <ImageIO/ImageIO.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

int32_t devboard_pdf_page_count(const char *path) {
  if (path == NULL) return -1;
  @autoreleasepool {
    NSString *nsPath = [NSString stringWithUTF8String:path];
    if (nsPath == nil) return -1;
    NSURL *url = [NSURL fileURLWithPath:nsPath];
    PDFDocument *doc = [[PDFDocument alloc] initWithURL:url];
    if (doc == nil) return -1;
    if ([doc isLocked]) return -2;
    NSUInteger count = [doc pageCount];
    if (count > INT32_MAX) return -1;
    return (int32_t)count;
  }
}

int32_t devboard_pdf_render_page_png(
  const char *path,
  uint32_t page_index,
  uint32_t max_w,
  uint32_t max_h,
  uint8_t **out_buf,
  size_t *out_len
) {
  if (path == NULL || out_buf == NULL || out_len == NULL) return -1;
  *out_buf = NULL;
  *out_len = 0;

  @autoreleasepool {
    NSString *nsPath = [NSString stringWithUTF8String:path];
    if (nsPath == nil) return -1;
    NSURL *url = [NSURL fileURLWithPath:nsPath];
    PDFDocument *doc = [[PDFDocument alloc] initWithURL:url];
    if (doc == nil || [doc isLocked]) return -1;
    if ((NSUInteger)page_index >= [doc pageCount]) return -2;

    PDFPage *page = [doc pageAtIndex:(NSUInteger)page_index];
    if (page == nil) return -2;

    PDFDisplayBox box = kPDFDisplayBoxCropBox;
    CGRect bounds = [page boundsForBox:box];
    if (bounds.size.width <= 0.0 || bounds.size.height <= 0.0) {
      box = kPDFDisplayBoxMediaBox;
      bounds = [page boundsForBox:box];
    }
    if (bounds.size.width <= 0.0 || bounds.size.height <= 0.0) {
      return -3;
    }

    NSInteger rotation = [page rotation] % 360;
    if (rotation < 0) rotation += 360;
    BOOL isRotated90 = (rotation == 90 || rotation == 270);
    CGFloat logicalW = isRotated90 ? bounds.size.height : bounds.size.width;
    CGFloat logicalH = isRotated90 ? bounds.size.width : bounds.size.height;

    CGFloat clampedMaxW = (CGFloat)(max_w > 0 ? max_w : 1920);
    CGFloat clampedMaxH = (CGFloat)(max_h > 0 ? max_h : 1080);
    if (clampedMaxW > 4096.0) clampedMaxW = 4096.0;
    if (clampedMaxH > 4096.0) clampedMaxH = 4096.0;

    CGFloat scale = fmin(clampedMaxW / logicalW, clampedMaxH / logicalH);
    if (scale <= 0.0) scale = 1.0;

    size_t pixelW = (size_t)fmax(1.0, round(logicalW * scale));
    size_t pixelH = (size_t)fmax(1.0, round(logicalH * scale));

    CGColorSpaceRef colorSpace = CGColorSpaceCreateDeviceRGB();
    if (colorSpace == NULL) return -4;

    CGContextRef ctx = CGBitmapContextCreate(
      NULL,
      pixelW,
      pixelH,
      8,
      pixelW * 4,
      colorSpace,
      (CGBitmapInfo)kCGImageAlphaPremultipliedLast | kCGBitmapByteOrder32Big
    );
    CGColorSpaceRelease(colorSpace);
    if (ctx == NULL) return -4;

    CGContextSetRGBFillColor(ctx, 1.0, 1.0, 1.0, 1.0);
    CGContextFillRect(ctx, CGRectMake(0.0, 0.0, (CGFloat)pixelW, (CGFloat)pixelH));
    CGContextSetInterpolationQuality(ctx, kCGInterpolationHigh);
    CGContextSetShouldAntialias(ctx, true);
    CGContextSetAllowsAntialiasing(ctx, true);

    CGContextSaveGState(ctx);
    CGContextScaleCTM(ctx, scale, scale);
    CGAffineTransform pageTransform = [page transformForBox:box];
    CGContextConcatCTM(ctx, pageTransform);
    [page drawWithBox:box toContext:ctx];
    CGContextRestoreGState(ctx);

    CGImageRef image = CGBitmapContextCreateImage(ctx);
    CGContextRelease(ctx);
    if (image == NULL) return -5;

    CFMutableDataRef pngData = CFDataCreateMutable(kCFAllocatorDefault, 0);
    if (pngData == NULL) {
      CGImageRelease(image);
      return -5;
    }

    CGImageDestinationRef dest = CGImageDestinationCreateWithData(
      pngData,
      CFSTR("public.png"),
      1,
      NULL
    );
    if (dest == NULL) {
      CFRelease(pngData);
      CGImageRelease(image);
      return -5;
    }

    CGImageDestinationAddImage(dest, image, NULL);
    BOOL finalized = CGImageDestinationFinalize(dest);
    CFRelease(dest);
    CGImageRelease(image);

    if (!finalized) {
      CFRelease(pngData);
      return -6;
    }

    CFIndex length = CFDataGetLength(pngData);
    if (length <= 0) {
      CFRelease(pngData);
      return -6;
    }

    uint8_t *copy = (uint8_t *)malloc((size_t)length);
    if (copy == NULL) {
      CFRelease(pngData);
      return -7;
    }

    memcpy(copy, CFDataGetBytePtr(pngData), (size_t)length);
    CFRelease(pngData);

    *out_buf = copy;
    *out_len = (size_t)length;
    return 0;
  }
}

void devboard_pdf_free_buffer(uint8_t *buf) {
  if (buf != NULL) {
    free(buf);
  }
}
