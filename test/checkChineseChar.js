// 检查中文字符的处理
const text1 = '文本1{"test": 1}'
const text2 = '文本一{"test": 1}'
const text3 = 'text1{"test": 1}'

console.log('测试不同的前置字符：')

// 测试1：中文+数字
console.log('\n文本1：', text1)
console.log('位置3的字符:', text1[3])
console.log('前一个字符:', text1[2])
console.log('是数字吗:', /[0-9]/.test(text1[2]))

// 测试2：纯中文
console.log('\n文本2：', text2)
console.log('位置3的字符:', text2[3])
console.log('前一个字符:', text2[2])
console.log('是数字吗:', /[0-9]/.test(text2[2]))

// 测试3：英文+数字
console.log('\n文本3：', text3)
console.log('位置5的字符:', text3[5])
console.log('前一个字符:', text3[4])
console.log('是数字吗:', /[0-9]/.test(text3[4]))