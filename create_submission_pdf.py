from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.platypus import Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.lib.enums import TA_LEFT
from pathlib import Path
from pypdf import PdfReader, PdfWriter

ROOT=Path('/mnt/data/CA3_DublinBikes')
WORK=ROOT/'_pdf_work'
WORK.mkdir(exist_ok=True)
cover=WORK/'cover_page.pdf'
W,H=A4
c=canvas.Canvas(str(cover),pagesize=A4)
navy=colors.HexColor('#142744'); blue=colors.HexColor('#1C5A83'); teal=colors.HexColor('#168C88'); gold=colors.HexColor('#E4B84F'); pale=colors.HexColor('#EAF2F6'); grey=colors.HexColor('#607080'); ink=colors.HexColor('#1D2B3A')
# top band
c.setFillColor(navy); c.rect(0,H-82*mm,W,82*mm,fill=1,stroke=0)
c.setFillColor(gold); c.rect(20*mm,H-25*mm,25*mm,2*mm,fill=1,stroke=0)
c.setFillColor(colors.white); c.setFont('Helvetica-Bold',10); c.drawString(20*mm,H-20*mm,'NATIONAL COLLEGE OF IRELAND  |  9BDAIB')
c.setFont('Helvetica-Bold',26); c.drawString(20*mm,H-43*mm,'THE DATASTORY CASE STUDY')
c.setFont('Helvetica-Bold',16); c.drawString(20*mm,H-55*mm,'Using Big Data and Live Information to')
c.drawString(20*mm,H-63*mm,'Improve Dublin Bikes Station Availability')
c.setFont('Helvetica',10); c.setFillColor(colors.HexColor('#D6E4EF')); c.drawString(20*mm,H-73*mm,'CA3 Final Project | Draft submission packet | 14 December 2026')
# details table
c.setFillColor(ink); c.setFont('Helvetica-Bold',13); c.drawString(20*mm,H-99*mm,'Submission details')
styles=getSampleStyleSheet()
cell=ParagraphStyle('cell',parent=styles['BodyText'],fontName='Helvetica',fontSize=9,leading=13,textColor=ink)
label=ParagraphStyle('label',parent=cell,fontName='Helvetica-Bold',textColor=blue)
data=[
 [Paragraph('Student name',label),Paragraph('[ENTER YOUR NAME]',cell)],
 [Paragraph('Student number',label),Paragraph('[ENTER YOUR STUDENT NUMBER]',cell)],
 [Paragraph('GitHub Pages link',label),Paragraph('[ADD YOUR PUBLISHED GITHUB.IO LINK]',cell)],
 [Paragraph('Google Sheet link',label),Paragraph('[ADD YOUR PUBLISHED GOOGLE SHEET LINK]',cell)],
 [Paragraph('AI provider',label),Paragraph('Google Gemini API - gemini-3.8-flash (planned; confirm deployed model)',cell)],
]
t=Table(data,colWidths=[42*mm,128*mm],rowHeights=[13*mm]*5)
t.setStyle(TableStyle([
 ('BACKGROUND',(0,0),(-1,-1),pale),('GRID',(0,0),(-1,-1),0.5,colors.HexColor('#B7C8D6')),
 ('VALIGN',(0,0),(-1,-1),'MIDDLE'),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),
 ('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5),
]))
t.wrapOn(c,W,H); t.drawOn(c,20*mm,H-171*mm)
# status callout
box_y=H-220*mm
c.setFillColor(colors.HexColor('#FFF4D8')); c.roundRect(20*mm,box_y,170*mm,35*mm,4*mm,fill=1,stroke=0)
c.setFillColor(colors.HexColor('#8A6115')); c.setFont('Helvetica-Bold',10); c.drawString(26*mm,box_y+26*mm,'IMPORTANT - COMPLETE BEFORE SUBMISSION')
c.setFillColor(ink); c.setFont('Helvetica',8.5)
lines=[
'This is a working draft packet. The Sheet, Worker and GitHub Pages site still need to be',
'published; eight live tool tests and screenshots are outstanding; and the reflection page',
'must be replaced with 300-500 words written by you without AI.'
]
for i,line in enumerate(lines): c.drawString(26*mm,box_y+18*mm-i*5*mm,line)
# included parts
c.setFillColor(ink); c.setFont('Helvetica-Bold',12); c.drawString(20*mm,box_y-14*mm,'Included in this PDF')
parts=['Executive deck (title slide + 8 substantive slides)','Technical appendix, source records, checks, policy and AI-use log','500-700 word business memo and one-page handover','Reflection placeholder - replace before final upload']
c.setFont('Helvetica',9)
for i,x in enumerate(parts):
 c.setFillColor(teal); c.circle(23*mm,box_y-23*mm-i*7*mm,1.3*mm,fill=1,stroke=0)
 c.setFillColor(ink); c.drawString(28*mm,box_y-24*mm-i*7*mm,x)
# footer
c.setFillColor(grey); c.setFont('Helvetica',7.5); c.drawString(20*mm,13*mm,'Dublin Bikes | Morning station redistribution decision-support prototype')
c.drawRightString(W-20*mm,13*mm,'Draft - not yet ready to upload')
c.save()

parts=[cover,WORK/'DataStory_Executive_Deck.pdf',ROOT/'_docx_render'/'CA3_Technical_Appendix_Memo_Handover_DRAFT.pdf']
writer=PdfWriter()
for part in parts:
    reader=PdfReader(str(part))
    for page in reader.pages: writer.add_page(page)
writer.add_outline_item('Cover page',0)
writer.add_outline_item('Executive deck',1)
writer.add_outline_item('Technical appendix, business memo, handover and reflection',10)
writer.add_metadata({'/Title':'CA3 Dublin Bikes DataStory - Draft submission packet','/Subject':'NCI 9BDAIB final project; complete live tool deployment and reflection before upload','/Author':'Student'})
out=ROOT/'CA3_DublinBikes_Submission_DRAFT_NOT_READY.pdf'
with open(out,'wb') as f: writer.write(f)
print(out)
print('pages',len(PdfReader(str(out)).pages))
