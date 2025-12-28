'use client';

import React, { useEffect, useRef } from 'react';
import { Twitter, Instagram, Linkedin } from 'lucide-react';

export default function PrivacyPage() {
  const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-fadeInUp');
          }
        });
      },
      { threshold: 0.1 }
    );

    sectionRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => {
      sectionRefs.current.forEach((ref) => {
        if (ref) observer.unobserve(ref);
      });
    };
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-6 sm:py-8 md:py-12 lg:py-16 max-w-4xl">
        {/* Заголовок */}
        <div className="text-center mb-6 sm:mb-8 animate-fadeInUp">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3 sm:mb-4 text-gray-900 font-manrope">
          Политика конфиденциальности
        </h1>
          <div className="text-center mb-6 sm:mb-8">
            <p className="text-lg sm:text-xl font-semibold text-gray-900 mb-1 sm:mb-2 font-manrope">Urist AI</p>
            <p className="text-xs sm:text-sm text-gray-700 font-manrope">Оператор: <strong className="font-semibold">Pro AI</strong></p>
            <p className="text-xs text-gray-500 mt-1 sm:mt-2 font-manrope">Дата вступления в силу: 28 декабря 2025 года</p>
          </div>
        </div>

        {/* Основной контент */}
        <div className="prose prose-lg max-w-none font-manrope">
          <div ref={(el) => (sectionRefs.current[0] = el)} className="opacity-0">
            <p className="text-xs sm:text-sm md:text-base leading-5 sm:leading-6 md:leading-7 text-gray-800 mb-3 sm:mb-4 md:mb-6 font-manrope">
              Мы в <strong className="font-semibold">Pro AI</strong> очень серьёзно относимся к защите вашей личной информации. Настоящая Политика конфиденциальности объясняет, какие данные мы собираем, как их используем, храним и защищаем при использовании вами сайта и сервиса <strong className="font-semibold">Urist AI</strong> (далее — <strong className="font-semibold">Сервис</strong>).
            </p>

            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-8 sm:mb-10 font-manrope">
              Используя Сервис, вы соглашаетесь с условиями этой Политики. Если вы не согласны — пожалуйста, прекратите использование сайта.
            </p>
          </div>

          {/* Раздел 1 */}
          <div ref={(el) => (sectionRefs.current[1] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">1. Кто мы</h2>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-2 sm:mb-3 font-manrope">
              Оператор персональных данных:
            </p>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-2 font-manrope">
              <strong className="font-semibold">Pro AI</strong>
            </p>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-2 font-manrope">
              Адрес: Республика Узбекистан, г. Ташкент
            </p>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-5 sm:mb-6 font-manrope">
              Контакт для вопросов по конфиденциальности: <a href="mailto:notferuz@gmail.com" className="text-blue-600 hover:text-blue-700 hover:underline font-medium transition-colors">notferuz@gmail.com</a>
            </p>
          </div>

          {/* Раздел 2 */}
          <div ref={(el) => (sectionRefs.current[2] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">2. Какие данные мы собираем</h2>
            
            <h3 className="text-base sm:text-lg md:text-xl font-semibold mt-4 sm:mt-5 md:mt-6 mb-2 sm:mb-3 text-gray-900 font-manrope">2.1. Данные, которые вы предоставляете сами</h3>
            <ul className="list-disc pl-4 sm:pl-5 md:pl-6 mb-3 sm:mb-4 md:mb-5 space-y-1.5 sm:space-y-2 text-xs sm:text-sm md:text-base leading-5 sm:leading-6 md:leading-7 text-gray-800 font-manrope">
              <li>Имя, email, номер телефона (если заполняете формы обратной связи или регистрацию)</li>
              <li>Ответы на вопросы мини-квиза (интересующие темы права, тип пользователя: физлицо/ИП/компания и т.д.)</li>
              <li>Текст ваших сообщений и запросов в чат или формы</li>
              <li>Любая другая информация, которую вы добровольно отправляете</li>
            </ul>

            <h3 className="text-base sm:text-lg md:text-xl font-semibold mt-4 sm:mt-5 md:mt-6 mb-2 sm:mb-3 text-gray-900 font-manrope">2.2. Автоматически собираемые данные</h3>
            <ul className="list-disc pl-4 sm:pl-5 md:pl-6 mb-3 sm:mb-4 md:mb-5 space-y-1.5 sm:space-y-2 text-xs sm:text-sm md:text-base leading-5 sm:leading-6 md:leading-7 text-gray-800 font-manrope">
              <li>Дата и время посещения сайта</li>
              <li>IP-адрес, тип браузера, устройство, язык</li>
              <li>Данные cookies (для улучшения работы сайта и аналитики)</li>
            </ul>

            <h3 className="text-base sm:text-lg md:text-xl font-semibold mt-4 sm:mt-5 md:mt-6 mb-2 sm:mb-3 text-gray-900 font-manrope">2.3. Данные, которые мы НЕ собираем</h3>
            <ul className="list-disc pl-4 sm:pl-5 md:pl-6 mb-4 sm:mb-5 md:mb-6 space-y-1.5 sm:space-y-2 text-xs sm:text-sm md:text-base leading-5 sm:leading-6 md:leading-7 text-gray-800 font-manrope">
              <li>Паспортные данные, ИНН, адреса проживания (если вы сами их не указываете)</li>
              <li>Платёжные данные (сервис пока полностью бесплатный)</li>
              <li>Точную геолокацию</li>
            </ul>
          </div>

          {/* Раздел 3 */}
          <div ref={(el) => (sectionRefs.current[3] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">3. Для чего мы используем ваши данные</h2>
            <ul className="list-disc pl-4 sm:pl-5 md:pl-6 mb-4 sm:mb-5 md:mb-6 space-y-1.5 sm:space-y-2 text-xs sm:text-sm md:text-base leading-5 sm:leading-6 md:leading-7 text-gray-800 font-manrope">
              <li>Предоставление услуг: ответы на юридические вопросы, генерация шаблонов документов, персонализация рекомендаций</li>
              <li>Улучшение качества Сервиса (анализ популярных тем, доработка ответов ИИ)</li>
              <li>Внутренняя аналитика и статистика (анонимная, без идентификации конкретных пользователей)</li>
              <li>Обратная связь и поддержка</li>
            </ul>
          </div>

          {/* Раздел 4 */}
          <div ref={(el) => (sectionRefs.current[4] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">4. Команда Urist AI</h2>
            <p className="text-xs sm:text-sm md:text-base leading-5 sm:leading-6 md:leading-7 text-gray-800 mb-3 sm:mb-4 md:mb-6 font-manrope">
              Мы — дружная команда создателей проекта 😊
            </p>

            {/* Карточки команды */}
            <div className="bg-white border border-gray-200 rounded-2xl p-3 sm:p-4 md:p-6 lg:p-8 mb-5 sm:mb-6 md:mb-8 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8 max-w-3xl mx-auto">
                {/* Карточка 1 - Anastasiya */}
                <div className="bg-white border border-gray-200 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300" style={{ borderRadius: '30px' }}>
                  {/* Фото квадратное */}
                  <div className="relative w-full aspect-square overflow-hidden bg-gray-100" style={{ borderRadius: '30px 30px 0 0' }}>
                    <img 
                      src="/anastasiya.jpeg" 
                      alt="Anastasiya P" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {/* Информация */}
                  <div className="p-3 sm:p-4 md:p-5 text-center">
                    <h3 className="text-base sm:text-lg md:text-xl font-semibold text-gray-900 mb-1 sm:mb-2 font-manrope">Anastasiya P</h3>
                    <p className="text-gray-600 text-xs sm:text-sm font-manrope">Founder</p>
                  </div>
                </div>

                {/* Карточка 2 - Feruz */}
                <div className="bg-white border border-gray-200 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300" style={{ borderRadius: '30px' }}>
                  {/* Фото квадратное */}
                  <div className="relative w-full aspect-square overflow-hidden bg-gray-100" style={{ borderRadius: '30px 30px 0 0' }}>
                    <img 
                      src="/feruz.jpg" 
                      alt="Feruz X" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {/* Информация */}
                  <div className="p-3 sm:p-4 md:p-5 text-center">
                    <h3 className="text-base sm:text-lg md:text-xl font-semibold text-gray-900 mb-1 sm:mb-2 font-manrope">Feruz X</h3>
                    <p className="text-gray-600 text-xs sm:text-sm font-manrope">CEO Founder</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Раздел 5 */}
          <div ref={(el) => (sectionRefs.current[5] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">5. Правовые основания обработки</h2>
            <ul className="list-disc pl-4 sm:pl-5 md:pl-6 mb-4 sm:mb-5 md:mb-6 space-y-1.5 sm:space-y-2 text-xs sm:text-sm md:text-base leading-5 sm:leading-6 md:leading-7 text-gray-800 font-manrope">
              <li>Ваше согласие (при использовании сайта и продолжении работы с ним)</li>
              <li>Необходимость для исполнения договора оказания услуг (бесплатное консультирование)</li>
              <li>Законные интересы оператора (улучшение сервиса, аналитика)</li>
            </ul>
          </div>

          {/* Раздел 6 */}
          <div ref={(el) => (sectionRefs.current[6] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">6. Хранение и защита данных</h2>
            <ul className="list-disc pl-4 sm:pl-5 md:pl-6 mb-4 sm:mb-5 md:mb-6 space-y-1.5 sm:space-y-2 text-xs sm:text-sm md:text-base leading-5 sm:leading-6 md:leading-7 text-gray-800 font-manrope">
              <li>Все данные хранятся на защищённых серверах в Республике Узбекистан и/или в странах ЕАЭС</li>
              <li>Применяются современные меры безопасности: шифрование, ограничение доступа, регулярные аудиты</li>
              <li>Срок хранения: пока вы используете Сервис + 6 месяцев после последней активности</li>
              <li>По вашему запросу мы удаляем все ваши данные в течение 30 дней</li>
            </ul>
          </div>

          {/* Раздел 7 */}
          <div ref={(el) => (sectionRefs.current[7] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">7. Передача данных третьим лицам</h2>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-3 sm:mb-4 font-manrope">
              Мы не продаём и не передаём ваши персональные данные третьим лицам, за исключением:
            </p>
            <ul className="list-disc pl-4 sm:pl-5 md:pl-6 mb-4 sm:mb-5 md:mb-6 space-y-1.5 sm:space-y-2 text-xs sm:text-sm md:text-base leading-5 sm:leading-6 md:leading-7 text-gray-800 font-manrope">
              <li>Хостинг-провайдеров и облачных сервисов (только для хранения и обработки)</li>
              <li>По требованию государственных органов в случаях, предусмотренных законодательством Республики Узбекистан</li>
            </ul>
          </div>

          {/* Раздел 8 */}
          <div ref={(el) => (sectionRefs.current[8] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">8. Ваши права</h2>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-3 sm:mb-4 font-manrope">
              Вы имеете право:
            </p>
            <ul className="list-disc pl-5 sm:pl-6 mb-3 sm:mb-4 space-y-2 text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 font-manrope">
              <li>Запросить доступ к своим данным</li>
              <li>Исправить неточные данные</li>
              <li>Потребовать удаление данных («право на забвение»)</li>
              <li>Ограничить обработку</li>
              <li>Отозвать согласие в любой момент</li>
            </ul>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-5 sm:mb-6 font-manrope">
              Для реализации прав пишите на <a href="mailto:notferuz@gmail.com" className="text-blue-600 hover:text-blue-700 hover:underline font-medium transition-colors">notferuz@gmail.com</a> — ответим в течение 10 рабочих дней.
            </p>
          </div>

          {/* Раздел 9 */}
          <div ref={(el) => (sectionRefs.current[9] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">9. Cookies и аналитика</h2>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-5 sm:mb-6 font-manrope">
              Мы используем cookies для улучшения работы сайта (сохранение настроек, аналитика посещаемости). Вы можете отключить cookies в настройках браузера, но некоторые функции сайта могут работать некорректно.
            </p>
          </div>

          {/* Раздел 10 */}
          <div ref={(el) => (sectionRefs.current[10] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">10. Изменения в Политике</h2>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-5 sm:mb-6 font-manrope">
              Мы можем обновлять эту Политику. Новая версия публикуется на этой странице. Продолжение использования сайта после изменений означает ваше согласие с ними.
            </p>
          </div>

          {/* Раздел 11 */}
          <div ref={(el) => (sectionRefs.current[11] = el)} className="opacity-0">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-6 md:mt-8 mb-2 sm:mb-3 md:mb-4 text-gray-900 font-manrope tracking-tight">11. Контакты</h2>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-2 sm:mb-3 font-manrope">
              По всем вопросам защиты данных:
            </p>
            <p className="text-sm sm:text-base leading-6 sm:leading-7 text-gray-800 mb-5 sm:mb-6 font-manrope">
              <a href="mailto:notferuz@gmail.com" className="text-blue-600 hover:text-blue-700 hover:underline font-medium transition-colors">notferuz@gmail.com</a>
            </p>
          </div>

          {/* Заключение */}
          <div ref={(el) => (sectionRefs.current[12] = el)} className="opacity-0 mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-gray-200 text-center">
            <p className="text-sm sm:text-base leading-6 text-gray-800 mb-2 sm:mb-3 font-manrope">
              Спасибо, что доверяете <strong className="font-semibold">Urist AI</strong>!
            </p>
            <p className="text-sm sm:text-base leading-6 text-gray-800 mb-2 sm:mb-3 font-manrope">
              Мы делаем всё, чтобы ваши юридические вопросы решались быстро, удобно и абсолютно конфиденциально.
            </p>
            <p className="text-sm sm:text-base leading-6 text-gray-800 font-manrope">
              С любовью,<br />
              команда Urist AI
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
