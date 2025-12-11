const fs = require('fs');
const pdf = require('pdf-parse');

async function testPDF() {
  try {
    const dataBuffer = fs.readFileSync('./2.pdf');
    const data = await pdf(dataBuffer);

    console.log('===== PDF 정보 =====');
    console.log('총 페이지 수:', data.numpages);
    console.log('총 텍스트 길이:', data.text.length);
    console.log('\n');

    // 전체 텍스트를 출력 (처음 5000자만)
    console.log('===== 전체 텍스트 시작 부분 (처음 5000자) =====');
    console.log(data.text.substring(0, 5000));
    console.log('\n');

    // 텍스트를 줄로 분리
    const lines = data.text.split('\n');
    console.log('===== 라인 정보 =====');
    console.log('총 라인 수:', lines.length);
    console.log('페이지당 예상 라인 수:', Math.ceil(lines.length / data.numpages));

    // 8-9페이지에 해당하는 부분 추출 (추정)
    const linesPerPage = Math.ceil(lines.length / data.numpages);
    const page8Start = 7 * linesPerPage;
    const page9End = 9 * linesPerPage;

    console.log('\n===== 추정 8-9페이지 내용 =====');
    console.log('라인 범위:', page8Start, '-', page9End);
    const page89Text = lines.slice(page8Start, page9End).join('\n');
    console.log(page89Text);

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testPDF();
