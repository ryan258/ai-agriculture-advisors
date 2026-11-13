"""Rebuild the brand PDF and campaign PNGs using WeasyPrint and Poppler."""

from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from weasyprint import HTML

ROOT = Path(__file__).resolve().parent
CAMPAIGN = ROOT / "assets" / "campaign"
IDENTITY = ROOT / "assets" / "identity"


def rasterize(pdf: Path, page: int, dpi: int, output: Path, transparent: bool = False):
    command = ["pdftocairo", "-png", "-r", str(dpi), "-f", str(page), "-l", str(page), "-singlefile"]
    if transparent:
        command.append("-transp")
    run([*command, str(pdf), str(output.with_suffix(""))], check=True)


def main():
    with TemporaryDirectory(prefix=".render-", dir=ROOT) as temp:
        work = Path(temp)
        book = HTML(filename=ROOT / "index.html").render(dpi=220, optimize_images=True)
        for page in book.pages:
            # The print edition can be shared without embedding the creator's paths.
            page.links[:] = [link for link in page.links if urlsplit(link[1]).scheme != "file"]
        book_file = work / "AI-Advisors-Brand-Guide.pdf"
        book.write_pdf(book_file, pdf_variant="pdf/ua-1")
        generated = [(book_file, ROOT / book_file.name)]

        layouts = HTML(filename=ROOT / "campaign.html").render()
        exports = (("open-graph", 96), ("social-square", 96), ("demo-title", 96), ("one-sheet", 300))
        if len(layouts.pages) != len(exports):
            raise SystemExit("Campaign layouts must render to four pages. Check for overflow.")
        campaign_pdf = work / "campaign.pdf"
        layouts.write_pdf(campaign_pdf)
        for number, (name, dpi) in enumerate(exports, start=1):
            image = work / f"{name}.png"
            rasterize(campaign_pdf, number, dpi, image)
            generated.append((image, CAMPAIGN / image.name))

        for source, name, width, height in (
            ("lockup-paper.svg", "lockup-paper-1200.png", 1200, 249),
            ("lockup-candlelight.svg", "lockup-candlelight-1200.png", 1200, 249),
            ("avatar.svg", "avatar-512.png", 512, 512),
            ("favicon.svg", "favicon-32.png", 32, 32),
        ):
            markup = f"""<!doctype html><html lang="en"><meta charset="utf-8">
            <title>AI Advisors raster export</title>
            <style>@page {{ size: {width}px {height}px; margin: 0 }}
            body {{ margin: 0 }} img {{ display: block; width: {width}px; height: {height}px }}</style>
            <img src="{source}" alt="AI Advisors"></html>"""
            identity_pdf = work / "identity.pdf"
            HTML(string=markup, base_url=IDENTITY.as_uri() + "/").write_pdf(identity_pdf)
            image = work / name
            rasterize(identity_pdf, 1, 96, image, transparent=True)
            generated.append((image, IDENTITY / name))

        for source, destination in generated:
            source.replace(destination)


if __name__ == "__main__":
    main()
