// ============================================
// Faker Type Categories - Danh mục đầy đủ
// ============================================
export const FAKER_CATEGORIES: Record<string, { label: string; methods: { value: string; label: string }[] }> = {
    'ID / Định danh': {
        label: 'ID / Định danh',
        methods: [
            { value: 'string.uuid', label: 'UUID / GUID' },
            { value: 'string.nanoid', label: 'NanoID' },
            { value: 'number.int', label: 'Số nguyên ngẫu nhiên' },
            { value: 'number.bigInt', label: 'BigInt' },
            { value: 'string.alphanumeric', label: 'Chuỗi chữ + số' },
            { value: 'string.numeric', label: 'Chuỗi số' },
            { value: 'string.alpha', label: 'Chuỗi chữ cái' },
            { value: 'custom.sequentialId', label: 'ID tăng dần (1, 2, 3...)' },
        ],
    },
    'Người dùng': {
        label: 'Người dùng',
        methods: [
            { value: 'person.firstName', label: 'Tên' },
            { value: 'person.lastName', label: 'Họ' },
            { value: 'person.fullName', label: 'Họ và tên' },
            { value: 'person.gender', label: 'Giới tính' },
            { value: 'person.jobTitle', label: 'Chức danh' },
            { value: 'person.jobArea', label: 'Lĩnh vực công việc' },
            { value: 'person.bio', label: 'Tiểu sử' },
            { value: 'person.prefix', label: 'Tiền tố (Mr, Ms...)' },
            { value: 'person.suffix', label: 'Hậu tố (Jr, Sr...)' },
            { value: 'person.zodiacSign', label: 'Cung hoàng đạo' },
        ],
    },
    'Internet': {
        label: 'Internet',
        methods: [
            { value: 'internet.email', label: 'Email' },
            { value: 'internet.userName', label: 'Tên người dùng' },
            { value: 'internet.url', label: 'URL' },
            { value: 'internet.ip', label: 'Địa chỉ IP' },
            { value: 'internet.ipv4', label: 'IPv4' },
            { value: 'internet.ipv6', label: 'IPv6' },
            { value: 'internet.password', label: 'Mật khẩu' },
            { value: 'internet.domainName', label: 'Tên miền' },
            { value: 'internet.avatar', label: 'Avatar URL' },
            { value: 'internet.mac', label: 'Địa chỉ MAC' },
            { value: 'internet.port', label: 'Số cổng' },
            { value: 'internet.userAgent', label: 'User Agent' },
            { value: 'internet.httpMethod', label: 'HTTP Method' },
            { value: 'internet.httpStatusCode', label: 'HTTP Status Code' },
        ],
    },
    'Điện thoại': {
        label: 'Điện thoại',
        methods: [
            { value: 'phone.number', label: 'Số điện thoại' },
            { value: 'phone.imei', label: 'IMEI' },
        ],
    },
    'Địa chỉ': {
        label: 'Địa chỉ',
        methods: [
            { value: 'location.street', label: 'Đường' },
            { value: 'location.streetAddress', label: 'Địa chỉ đường' },
            { value: 'location.city', label: 'Thành phố' },
            { value: 'location.state', label: 'Tỉnh / Bang' },
            { value: 'location.country', label: 'Quốc gia' },
            { value: 'location.countryCode', label: 'Mã quốc gia' },
            { value: 'location.zipCode', label: 'Mã bưu điện' },
            { value: 'location.latitude', label: 'Vĩ độ' },
            { value: 'location.longitude', label: 'Kinh độ' },
            { value: 'location.buildingNumber', label: 'Số nhà' },
        ],
    },
    'Văn bản': {
        label: 'Văn bản',
        methods: [
            { value: 'lorem.word', label: 'Một từ' },
            { value: 'lorem.words', label: 'Nhiều từ' },
            { value: 'lorem.sentence', label: 'Một câu' },
            { value: 'lorem.sentences', label: 'Nhiều câu' },
            { value: 'lorem.paragraph', label: 'Đoạn văn' },
            { value: 'lorem.paragraphs', label: 'Nhiều đoạn văn' },
            { value: 'lorem.text', label: 'Văn bản dài' },
            { value: 'lorem.slug', label: 'Slug URL' },
            { value: 'lorem.lines', label: 'Nhiều dòng' },
        ],
    },
    'Số': {
        label: 'Số',
        methods: [
            { value: 'number.int', label: 'Số nguyên' },
            { value: 'custom.smallInt', label: 'Số nguyên nhỏ (0-32767)' },
            { value: 'custom.tinyInt', label: 'Số siêu nhỏ (0-255)' },
            { value: 'number.float', label: 'Số thập phân' },
            { value: 'number.bigInt', label: 'Số lớn (BigInt)' },
            { value: 'number.binary', label: 'Nhị phân' },
            { value: 'number.octal', label: 'Bát phân' },
            { value: 'number.hex', label: 'Thập lục phân' },
        ],
    },
    'Ngày tháng': {
        label: 'Ngày tháng',
        methods: [
            { value: 'date.past', label: 'Ngày trong quá khứ' },
            { value: 'date.future', label: 'Ngày trong tương lai' },
            { value: 'date.recent', label: 'Ngày gần đây' },
            { value: 'date.soon', label: 'Ngày sắp tới' },
            { value: 'custom.now', label: 'Ngày hiện tại (UTC)' },
            { value: 'custom.nowVN', label: 'Ngày hiện tại (VN+07:00)' },
            { value: 'date.birthdate', label: 'Ngày sinh' },
            { value: 'date.anytime', label: 'Ngày bất kỳ' },
        ],
    },
    'Công ty': {
        label: 'Công ty',
        methods: [
            { value: 'company.name', label: 'Tên công ty' },
            { value: 'company.buzzPhrase', label: 'Slogan' },
            { value: 'company.catchPhrase', label: 'Khẩu hiệu' },
        ],
    },
    'Tài chính': {
        label: 'Tài chính',
        methods: [
            { value: 'finance.amount', label: 'Số tiền' },
            { value: 'finance.currency', label: 'Tiền tệ' },
            { value: 'finance.currencyCode', label: 'Mã tiền tệ (USD, VND...)' },
            { value: 'finance.accountNumber', label: 'Số tài khoản' },
            { value: 'finance.creditCardNumber', label: 'Số thẻ tín dụng' },
            { value: 'finance.creditCardCVV', label: 'CVV' },
            { value: 'finance.bitcoinAddress', label: 'Địa chỉ Bitcoin' },
            { value: 'finance.iban', label: 'IBAN' },
            { value: 'finance.bic', label: 'BIC/SWIFT' },
            { value: 'finance.transactionType', label: 'Loại giao dịch' },
        ],
    },
    'Hình ảnh': {
        label: 'Hình ảnh',
        methods: [
            { value: 'image.url', label: 'URL hình ảnh' },
            { value: 'image.avatar', label: 'Avatar' },
            { value: 'image.urlPlaceholder', label: 'Placeholder (kích thước tùy chỉnh)' },
        ],
    },
    'Màu sắc': {
        label: 'Màu sắc',
        methods: [
            { value: 'color.rgb', label: 'RGB' },
            { value: 'color.human', label: 'Tên màu' },
            { value: 'color.hsl', label: 'HSL' },
            { value: 'color.cmyk', label: 'CMYK' },
        ],
    },
    'Boolean / Kiểu dữ liệu': {
        label: 'Boolean / Kiểu dữ liệu',
        methods: [
            { value: 'datatype.boolean', label: 'True / False (Ngẫu nhiên)' },
            { value: 'custom.true', label: 'Luôn luôn True' },
            { value: 'custom.false', label: 'Luôn luôn False' },
        ],
    },
    'Hệ thống / File': {
        label: 'Hệ thống / File',
        methods: [
            { value: 'system.fileName', label: 'Tên file' },
            { value: 'system.fileExt', label: 'Đuôi file' },
            { value: 'system.mimeType', label: 'MIME Type' },
            { value: 'system.filePath', label: 'Đường dẫn file' },
            { value: 'system.directoryPath', label: 'Đường dẫn thư mục' },
        ],
    },
    'Phương tiện': {
        label: 'Phương tiện',
        methods: [
            { value: 'vehicle.vehicle', label: 'Xe' },
            { value: 'vehicle.manufacturer', label: 'Hãng xe' },
            { value: 'vehicle.model', label: 'Model xe' },
            { value: 'vehicle.vin', label: 'Số VIN' },
            { value: 'vehicle.vrm', label: 'Biển số xe' },
        ],
    },
    'Thương mại': {
        label: 'Thương mại',
        methods: [
            { value: 'commerce.productName', label: 'Tên sản phẩm' },
            { value: 'commerce.price', label: 'Giá' },
            { value: 'commerce.productAdjective', label: 'Tính từ sản phẩm' },
            { value: 'commerce.productMaterial', label: 'Chất liệu' },
            { value: 'commerce.department', label: 'Phòng ban' },
            { value: 'commerce.isbn', label: 'ISBN' },
        ],
    },
    'Khoa học': {
        label: 'Khoa học',
        methods: [
            { value: 'science.chemicalElement', label: 'Nguyên tố hóa học' },
            { value: 'science.unit', label: 'Đơn vị đo lường' },
        ],
    },
    'Giá trị cố định': {
        label: 'Giá trị cố định',
        methods: [
            { value: 'custom.null', label: 'NULL' },
            { value: 'custom.emptyString', label: 'Chuỗi rỗng' },
            { value: 'custom.zero', label: 'Số 0' },
            { value: 'custom.true', label: 'True' },
            { value: 'custom.false', label: 'False' },

        ],
    },
};

// Flatten to Select options with group headers
export const FAKER_TYPE_OPTIONS: { label: string; value: string; group?: string }[] = [];
for (const [groupName, group] of Object.entries(FAKER_CATEGORIES)) {
    for (const method of group.methods) {
        FAKER_TYPE_OPTIONS.push({
            label: `${method.label} (${method.value})`,
            value: method.value,
            group: groupName,
        });
    }
}

// Grouped options for Select with OptGroup
export const FAKER_TYPE_GROUPED_OPTIONS = Object.entries(FAKER_CATEGORIES).map(([groupName, group]) => ({
    label: groupName,
    options: group.methods.map(m => ({
        label: `${m.label} (${m.value})`,
        value: m.value,
    })),
}));

// Auto-suggest faker type based on column name and data type
export function suggestFakerType(columnName: string, dataType: string): string {
    const name = columnName.toLowerCase();
    const type = dataType.toLowerCase();

    // === ID / Định danh ===
    if (name === 'id' || name.endsWith('_id') || name.endsWith('id')) {
        if (type.includes('uniqueidentifier') || type.includes('uuid')) return 'string.uuid';
        return 'number.int';
    }
    if (name.includes('uuid') || name.includes('guid')) return 'string.uuid';

    // === Người dùng ===
    if (name.includes('email')) return 'internet.email';
    if (name.includes('first') && name.includes('name')) return 'person.firstName';
    if (name.includes('last') && name.includes('name')) return 'person.lastName';
    if (name === 'name' || name.includes('fullname') || name.includes('full_name') || name.includes('hoten')) return 'person.fullName';
    if (name.includes('phone') || name.includes('tel') || name.includes('mobile') || name.includes('dienthoai') || name.includes('sdt')) return 'phone.number';
    if (name.includes('gender') || name.includes('sex') || name.includes('gioitinh')) return 'person.gender';
    if (name.includes('username') || name.includes('user_name') || name.includes('tendangnhap')) return 'internet.userName';
    if (name.includes('password') || name.includes('pass') || name.includes('matkhau')) return 'internet.password';
    if (name.includes('title') || name.includes('job') || name.includes('chucdanh')) return 'person.jobTitle';
    if (name.includes('bio') || name.includes('about') || name.includes('summary') || name.includes('gioithieu')) return 'lorem.sentences';

    // === Địa chỉ ===
    if (name.includes('address') || name.includes('street') || name.includes('diachi')) return 'location.streetAddress';
    if (name.includes('city') || name.includes('thanhpho')) return 'location.city';
    if (name.includes('state') || name.includes('province') || name.includes('tinh')) return 'location.state';
    if (name.includes('country') || name.includes('quocgia')) return 'location.country';
    if (name.includes('zip') || name.includes('postal') || name.includes('mabuudien')) return 'location.zipCode';
    if (name.includes('lat')) return 'location.latitude';
    if (name.includes('lng') || name.includes('lon')) return 'location.longitude';

    // === Internet ===
    if (name.includes('url') || name.includes('website') || name.includes('link')) return 'internet.url';
    if (name.includes('avatar') || name.includes('photo') || name.includes('image') || name.includes('img') || name.includes('hinhanh')) return 'image.avatar';
    if (name.includes('ip')) return 'internet.ipv4';
    if (name.includes('domain') || name.includes('tenmien')) return 'internet.domainName';

    // === Tài chính ===
    if (name.includes('amount') || name.includes('price') || name.includes('cost') || name.includes('total') || name.includes('gia') || name.includes('sotien')) return 'finance.amount';
    if (name.includes('currency') || name.includes('tiente')) return 'finance.currencyCode';
    if (name.includes('account') || name.includes('taikhoan')) return 'finance.accountNumber';

    // === Công ty ===
    if (name.includes('company') || name.includes('organization') || name.includes('org') || name.includes('congty') || name.includes('tochuc')) return 'company.name';

    // === Văn bản ===
    if (name.includes('desc') || name.includes('description') || name.includes('content') || name.includes('body') || name.includes('note') || name.includes('mota') || name.includes('noidung') || name.includes('ghichu')) return 'lorem.paragraph';
    if (name.includes('slug')) return 'lorem.slug';

    // === Màu sắc ===
    if (name.includes('color') || name.includes('colour') || name.includes('mausac')) return 'color.human';

    // === Ngày tháng ===
    if (name.includes('created') || name.includes('ngaytao') || name.includes('createdat')) return 'custom.nowVN';
    if (name.includes('updated') || name.includes('ngaycapnhat') || name.includes('updatedat') || name.includes('modified')) return 'custom.nowVN';
    if (name.includes('birth') || name.includes('dob') || name.includes('ngaysinh')) return 'date.birthdate';
    if (name.includes('expire') || name.includes('deadline') || name.includes('due') || name.includes('hansu') || name.includes('hethan')) return 'date.future';
    if (name.includes('date') || name.includes('ngay')) return 'date.past';

    // === Sản phẩm ===
    if (name.includes('product') || name.includes('sanpham')) return 'commerce.productName';

    // === Type-based fallback ===
    if (type.includes('uniqueidentifier') || type.includes('uuid')) return 'string.uuid';
    // === Số / Khác ===
    if (type.includes('tinyint')) return 'custom.tinyInt';
    if (type.includes('smallint')) return 'custom.smallInt';
    if (type.includes('int') || type.includes('long') || type.includes('bigint')) return 'number.int';
    if (type.includes('float') || type.includes('decimal') || type.includes('numeric') || type.includes('double') || type.includes('money') || type.includes('real')) return 'number.float';
    if (type.includes('bool') || type.includes('bit')) return 'datatype.boolean';
    if (type.includes('date') || type.includes('time') || type.includes('timestamp') || type.includes('datetime') || type.includes('timestamp')) return 'custom.nowVN';
    if (type.includes('text') || type.includes('ntext') || type.includes('clob')) return 'lorem.paragraph';
    if (type.includes('char') || type.includes('varchar') || type.includes('nvarchar') || type.includes('nchar')) return 'lorem.word';
    if (type.includes('binary') || type.includes('varbinary') || type.includes('blob') || type.includes('image')) return 'string.alphanumeric';
    if (type.includes('json') || type.includes('xml')) return 'lorem.sentence';

    return 'lorem.word';
}
